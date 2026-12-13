-- WhatsApp inbox, stage 2: the staff chat screen (/admin/whatsapp).
--
-- 1. Each conversation points at its latest message, so the screen lists
--    conversations with their last message in one read, and carries since
--    when a customer message waits for an answer.
-- 2. wa_handoffs: a conversation passed to staff (by the bot, from stage 3),
--    open until staff mark it handled. At most one open per conversation.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

ALTER TABLE public.wa_conversations
  ADD COLUMN IF NOT EXISTS last_message_id uuid REFERENCES public.wa_messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_message_at timestamptz,
  -- When we received the first customer message nobody answered yet: set by
  -- a customer message, cleared by a bot or staff message and by "טופל".
  -- By receipt time, so a message Meta delivers late still waits.
  ADD COLUMN IF NOT EXISTS customer_waiting_since timestamptz;

CREATE INDEX IF NOT EXISTS wa_conversations_last_message_idx
  ON public.wa_conversations (last_message_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS wa_conversations_waiting_idx
  ON public.wa_conversations (customer_waiting_since) WHERE customer_waiting_since IS NOT NULL;

-- The last message time now orders the list; the customer-only index is not needed.
DROP INDEX IF EXISTS public.wa_conversations_last_customer_idx;

-- Each new message moves its conversation forward: the last message, and the
-- last customer or staff message time (a message delivered late never moves
-- either back); a customer message starts the wait, any answer ends it.
CREATE OR REPLACE FUNCTION public.wa_messages_stamp_conversation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.wa_conversations
  SET
    last_message_id = CASE
      WHEN last_message_at IS NULL OR NEW.sent_at >= last_message_at THEN NEW.id
      ELSE last_message_id
    END,
    last_message_at = GREATEST(last_message_at, NEW.sent_at),
    last_customer_message_at = CASE
      WHEN NEW.author = 'customer' THEN GREATEST(last_customer_message_at, NEW.sent_at)
      ELSE last_customer_message_at
    END,
    last_staff_message_at = CASE
      WHEN NEW.author = 'staff' THEN GREATEST(last_staff_message_at, NEW.sent_at)
      ELSE last_staff_message_at
    END,
    customer_waiting_since = CASE
      WHEN NEW.author = 'customer' THEN COALESCE(customer_waiting_since, NEW.created_at)
      ELSE NULL
    END
  WHERE id = NEW.conversation_id;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wa_messages_stamp_conversation() FROM PUBLIC, anon, authenticated;

-- Messages stored before this migration: a conversation whose last message
-- is the customer's waits since that message.
UPDATE public.wa_conversations c
SET
  last_message_id = m.id,
  last_message_at = m.sent_at,
  customer_waiting_since = CASE WHEN m.author = 'customer' THEN m.created_at END
FROM (
  SELECT DISTINCT ON (conversation_id) conversation_id, id, sent_at, author, created_at
  FROM public.wa_messages
  ORDER BY conversation_id, sent_at DESC, created_at DESC
) m
WHERE m.conversation_id = c.id AND c.last_message_id IS NULL;

CREATE TABLE IF NOT EXISTS public.wa_handoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.wa_conversations(id) ON DELETE CASCADE,
  -- The conversation's branch when it was passed, so it reaches that branch's manager.
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  -- Why it was passed, in a few words (asked for a person, complaint, ...).
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 200),
  -- What the customer wants, for whoever picks it up.
  summary text CHECK (length(summary) <= 2000),
  opened_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  closed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS wa_handoffs_one_open
  ON public.wa_handoffs (conversation_id) WHERE closed_at IS NULL;

ALTER TABLE public.wa_handoffs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_handoffs FROM anon, authenticated;
