-- The player gets the Weekly report on WhatsApp too (owner, 2026-12-01), with a
-- link to the player's own report page. Like the parent's pair, each sent row
-- records the WhatsApp message id or why the player got none: no_phone,
-- same_phone (the parent's message went to the same number), no_template, or
-- whatsapp_failed: <error>. Additive; nothing existing changes.
alter table public.weekly_reports
  add column player_message_id text,
  add column player_skip_reason text;
