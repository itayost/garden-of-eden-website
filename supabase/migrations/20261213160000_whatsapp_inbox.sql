-- WhatsApp inbox: the conversations on the system's WhatsApp number (the
-- number every template goes out from), the messages in them, and the
-- switches that let the customer service bot answer. Written by the inbound
-- webhook (/api/webhooks/whatsapp), the staff chat screen and the bot.
--
-- Read and written only by server code with the service role: RLS is on with
-- no policies, and anon and authenticated have no grants. Safe to rerun.

-- One row per customer phone.
CREATE TABLE IF NOT EXISTS public.wa_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- The customer's WhatsApp id as Meta sends it: digits only, 972XXXXXXXXX for Israel.
  phone text NOT NULL UNIQUE CHECK (phone ~ '^[0-9]{8,15}$'),
  -- The name on the customer's WhatsApp profile, as Meta last sent it.
  contact_name text CHECK (length(contact_name) <= 200),
  -- bot: the bot may answer; staff: a person handles it and the bot stays silent.
  mode text NOT NULL DEFAULT 'bot' CHECK (mode IN ('bot', 'staff')),
  -- The branch the conversation belongs to, once known (an identified trainee).
  branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL,
  last_customer_message_at timestamptz,
  last_staff_message_at timestamptz,
  -- When staff last opened the conversation.
  staff_read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wa_conversations_last_customer_idx
  ON public.wa_conversations (last_customer_message_at DESC NULLS LAST);

-- Every message in or out, text only (media is recorded by kind, not stored).
CREATE TABLE IF NOT EXISTS public.wa_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.wa_conversations(id) ON DELETE CASCADE,
  -- Meta's message id (wamid). Unique, so a webhook Meta delivers twice is stored once.
  wa_message_id text UNIQUE CHECK (length(wa_message_id) <= 200),
  -- customer: incoming; bot and staff: outgoing.
  author text NOT NULL CHECK (author IN ('customer', 'bot', 'staff')),
  -- The staff member who wrote an outgoing staff message.
  staff_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  -- text, button, interactive, flow_reply, image, audio, video, document, sticker, location, contacts, template, other.
  kind text NOT NULL CHECK (length(kind) BETWEEN 1 AND 40),
  body text CHECK (length(body) <= 4096),
  -- When the message was sent: Meta's timestamp for an incoming one.
  sent_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS wa_messages_conversation_sent_idx
  ON public.wa_messages (conversation_id, sent_at DESC);

-- Each new message moves its conversation's last customer or staff message
-- time forward, in the same transaction as the insert (a message delivered
-- late never moves it back).
CREATE OR REPLACE FUNCTION public.wa_messages_stamp_conversation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.author = 'customer' THEN
    UPDATE public.wa_conversations
    SET last_customer_message_at = GREATEST(last_customer_message_at, NEW.sent_at)
    WHERE id = NEW.conversation_id;
  ELSIF NEW.author = 'staff' THEN
    UPDATE public.wa_conversations
    SET last_staff_message_at = GREATEST(last_staff_message_at, NEW.sent_at)
    WHERE id = NEW.conversation_id;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.wa_messages_stamp_conversation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS wa_messages_stamp_conversation ON public.wa_messages;
CREATE TRIGGER wa_messages_stamp_conversation
  AFTER INSERT ON public.wa_messages
  FOR EACH ROW EXECUTE FUNCTION public.wa_messages_stamp_conversation();

-- The bot's switches: one row with no branch (the global switch) and one row
-- per branch. A missing row is off. The bot answers only while both the
-- global switch and the conversation's branch switch (when it has a branch)
-- are on.
CREATE TABLE IF NOT EXISTS public.wa_bot_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT wa_bot_settings_one_per_branch UNIQUE NULLS NOT DISTINCT (branch_id)
);

ALTER TABLE public.wa_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wa_bot_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.wa_conversations FROM anon, authenticated;
REVOKE ALL ON public.wa_messages FROM anon, authenticated;
REVOKE ALL ON public.wa_bot_settings FROM anon, authenticated;
