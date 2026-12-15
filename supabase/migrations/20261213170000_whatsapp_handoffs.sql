-- WhatsApp inbox, stage 2: the staff chat screen (/admin/whatsapp).
--
-- 1. Each conversation points at its latest message, so the screen lists
--    conversations with their last message in one read, and carries since
--    when it waits for staff (waiting_since), kept by the database alone.
-- 2. wa_handoffs: a conversation passed to staff (by the bot, from stage 3),
--    open until staff mark it handled. At most one open per conversation.
-- 3. wa_mark_handled: "טופל" in one transaction, refused if a message
--    arrived since the screen was shown.
-- 4. wa_open_handoff: the bot's handoff in one transaction (staff mode, the
--    branch, the open handoff), refused if a message arrived since.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

ALTER TABLE public.wa_conversations
  ADD COLUMN IF NOT EXISTS last_message_id uuid REFERENCES public.wa_messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_message_at timestamptz,
  -- Since when it waits for staff: the first unanswered customer message (by
  -- receipt time, so a message Meta delivers late still waits) or an opened
  -- handoff. Cleared by a staff message, by a bot message while no handoff
  -- is open, and by "טופל".
  ADD COLUMN IF NOT EXISTS waiting_since timestamptz;

CREATE INDEX IF NOT EXISTS wa_conversations_last_message_idx
  ON public.wa_conversations (last_message_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS wa_conversations_waiting_idx
  ON public.wa_conversations (waiting_since) WHERE waiting_since IS NOT NULL;
-- The screen polls the newest change to decide whether to refresh.
CREATE INDEX IF NOT EXISTS wa_conversations_updated_idx
  ON public.wa_conversations (updated_at DESC);

-- The last message time now orders the list; the customer-only index is not needed.
DROP INDEX IF EXISTS public.wa_conversations_last_customer_idx;

-- The screen names a parent by their child's guardian_phone, on every read.
CREATE INDEX IF NOT EXISTS profiles_guardian_phone_idx
  ON public.profiles (guardian_phone) WHERE deleted_at IS NULL AND guardian_phone IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.wa_handoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.wa_conversations(id) ON DELETE CASCADE,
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

-- Each new message moves its conversation forward: the last message and the
-- last customer message time (a message delivered late never moves either
-- back), the wait, and staff mode once staff write.
CREATE OR REPLACE FUNCTION public.wa_messages_stamp_conversation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.wa_conversations c
  SET
    last_message_id = CASE
      WHEN c.last_message_at IS NULL OR NEW.sent_at >= c.last_message_at THEN NEW.id
      ELSE c.last_message_id
    END,
    last_message_at = GREATEST(c.last_message_at, NEW.sent_at),
    last_customer_message_at = CASE
      WHEN NEW.author = 'customer' THEN GREATEST(c.last_customer_message_at, NEW.sent_at)
      ELSE c.last_customer_message_at
    END,
    waiting_since = CASE
      WHEN NEW.author = 'customer' THEN COALESCE(c.waiting_since, NEW.created_at)
      WHEN NEW.author = 'bot' AND EXISTS (
        SELECT 1 FROM public.wa_handoffs h WHERE h.conversation_id = c.id AND h.closed_at IS NULL
      ) THEN c.waiting_since
      ELSE NULL
    END,
    mode = CASE WHEN NEW.author = 'staff' THEN 'staff' ELSE c.mode END,
    updated_at = now()
  WHERE c.id = NEW.conversation_id;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wa_messages_stamp_conversation() FROM PUBLIC, anon, authenticated;

-- An opened handoff makes its conversation wait.
CREATE OR REPLACE FUNCTION public.wa_handoffs_stamp_conversation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.wa_conversations
  SET waiting_since = COALESCE(waiting_since, NEW.opened_at), updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wa_handoffs_stamp_conversation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS wa_handoffs_stamp_conversation ON public.wa_handoffs;
CREATE TRIGGER wa_handoffs_stamp_conversation
  AFTER INSERT ON public.wa_handoffs
  FOR EACH ROW EXECUTE FUNCTION public.wa_handoffs_stamp_conversation();

-- Nothing reads these; the trigger above no longer writes them.
ALTER TABLE public.wa_conversations
  DROP COLUMN IF EXISTS last_staff_message_at,
  DROP COLUMN IF EXISTS staff_read_at;

-- Messages stored before this migration: a conversation whose last message
-- is the customer's waits since that message.
UPDATE public.wa_conversations c
SET
  last_message_id = m.id,
  last_message_at = m.sent_at,
  waiting_since = CASE WHEN m.author = 'customer' THEN m.created_at END
FROM (
  SELECT DISTINCT ON (conversation_id) conversation_id, id, sent_at, author, created_at
  FROM public.wa_messages
  ORDER BY conversation_id, sent_at DESC, created_at DESC
) m
WHERE m.conversation_id = c.id AND c.last_message_id IS NULL;

-- "טופל": back to the bot, no longer waiting, the open handoff closed. Only
-- while the conversation's last message is still the one the screen showed;
-- false (nothing changed) when another message came in since.
CREATE OR REPLACE FUNCTION public.wa_mark_handled(
  p_conversation_id uuid,
  p_shown_last_message_id uuid,
  p_staff_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.wa_conversations
  SET mode = 'bot', waiting_since = NULL, updated_at = now()
  WHERE id = p_conversation_id
    AND last_message_id IS NOT DISTINCT FROM p_shown_last_message_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  UPDATE public.wa_handoffs
  SET closed_at = now(), closed_by = p_staff_id
  WHERE conversation_id = p_conversation_id AND closed_at IS NULL;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.wa_mark_handled(uuid, uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_mark_handled(uuid, uuid, uuid) TO service_role;

-- The bot passes a conversation to staff: staff mode, the branch the bot
-- learned when none is stored, and an open handoff (one already open does the
-- job), in one transaction. Only while the conversation is still the bot's and
-- its last message is the one the bot answered; false (nothing changed) when
-- another message came in or staff took over.
CREATE OR REPLACE FUNCTION public.wa_open_handoff(
  p_conversation_id uuid,
  p_answered_message_id uuid,
  p_reason text,
  p_summary text,
  p_branch_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  UPDATE public.wa_conversations
  SET mode = 'staff', branch_id = COALESCE(branch_id, p_branch_id), updated_at = now()
  WHERE id = p_conversation_id
    AND mode = 'bot'
    AND last_message_id IS NOT DISTINCT FROM p_answered_message_id;
  IF NOT FOUND THEN
    RETURN false;
  END IF;

  INSERT INTO public.wa_handoffs (conversation_id, reason, summary)
  VALUES (p_conversation_id, p_reason, NULLIF(p_summary, ''))
  ON CONFLICT (conversation_id) WHERE closed_at IS NULL DO NOTHING;
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.wa_open_handoff(uuid, uuid, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.wa_open_handoff(uuid, uuid, text, text, uuid) TO service_role;
