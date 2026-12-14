-- Where a lead finds it more convenient to train, as the sheet's form answered
-- it ("חיפה", "קריית אתא"). Written by the leads webhook; shown to staff on the
-- leads table and the lead sheet. Null when the form did not ask.
alter table public.leads
  add column if not exists preferred_location text
    check (preferred_location is null or char_length(preferred_location) <= 50);

comment on column public.leads.preferred_location is
  'Where the lead finds it more convenient to train, from the leads sheet form';
