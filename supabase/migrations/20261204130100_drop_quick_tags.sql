-- Quick tags and slot notes are gone: the shift report is the only place a
-- coach marks a trainee (owner, 2026-12-04). Both tables were empty in
-- production on 2026-12-04, and no function or view reads them.
--
-- Apply AFTER deploying the code that no longer reads them.

DROP TABLE IF EXISTS slot_trainee_tags;
DROP TABLE IF EXISTS slot_trainee_notes;
