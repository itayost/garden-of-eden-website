-- WhatsApp inbox: messages the system sends by itself (the Weekly report and
-- "התגעגענו" templates, to the parent and to the player) are stored in the
-- conversation of the number they went to, as author 'system', so staff see
-- on /admin/whatsapp what each family got.
--
-- A system message moves only the conversation's own pointer to its latest
-- system message (last_system_message_id / _at) and updated_at. It never
-- moves last_message_id / last_message_at, the wait or the mode: the bot's
-- and "טופל"'s checks against the last message, the staff list's newest
-- conversations and a family waiting for staff are all as before.
--
-- Read and written only by server code with the service role, as before.
-- Safe to rerun.

ALTER TABLE public.wa_messages DROP CONSTRAINT IF EXISTS wa_messages_author_check;
ALTER TABLE public.wa_messages
  ADD CONSTRAINT wa_messages_author_check CHECK (author IN ('customer', 'bot', 'staff', 'system'));

ALTER TABLE public.wa_conversations
  ADD COLUMN IF NOT EXISTS last_system_message_id uuid REFERENCES public.wa_messages(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_system_message_at timestamptz;

-- The staff list also reads the conversations that got a system message lately.
CREATE INDEX IF NOT EXISTS wa_conversations_last_system_message_idx
  ON public.wa_conversations (last_system_message_at DESC) WHERE last_system_message_at IS NOT NULL;

CREATE OR REPLACE FUNCTION public.wa_messages_stamp_conversation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.author = 'system' THEN
    UPDATE public.wa_conversations c
    SET
      last_system_message_id = CASE
        WHEN c.last_system_message_at IS NULL OR NEW.sent_at >= c.last_system_message_at THEN NEW.id
        ELSE c.last_system_message_id
      END,
      last_system_message_at = GREATEST(c.last_system_message_at, NEW.sent_at),
      updated_at = now()
    WHERE c.id = NEW.conversation_id;
    RETURN NULL;
  END IF;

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
