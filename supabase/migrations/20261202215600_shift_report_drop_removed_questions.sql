-- Five shift report questions were removed from the form: complaints about
-- training, not enough attention, PRO program candidates, social skills and
-- homework messages. The owner chose to drop their columns and the answers in
-- them (2026-12-02).
--
-- Apply only AFTER the code that no longer reads or writes these columns is
-- live: the code before it selects them by name.

ALTER TABLE trainer_shift_reports
  DROP COLUMN IF EXISTS has_complaints,
  DROP COLUMN IF EXISTS complaints_trainee_ids,
  DROP COLUMN IF EXISTS complaints_details,
  DROP COLUMN IF EXISTS complaints_per_trainee,

  DROP COLUMN IF EXISTS has_insufficient_attention,
  DROP COLUMN IF EXISTS insufficient_attention_trainee_ids,
  DROP COLUMN IF EXISTS insufficient_attention_details,
  DROP COLUMN IF EXISTS insufficient_attention_per_trainee,

  DROP COLUMN IF EXISTS has_pro_candidates,
  DROP COLUMN IF EXISTS pro_candidates_trainee_ids,
  DROP COLUMN IF EXISTS pro_candidates_details,
  DROP COLUMN IF EXISTS pro_candidates_per_trainee,

  DROP COLUMN IF EXISTS has_social_skills,
  DROP COLUMN IF EXISTS social_skills_trainee_ids,
  DROP COLUMN IF EXISTS social_skills_details,
  DROP COLUMN IF EXISTS social_skills_per_trainee,

  DROP COLUMN IF EXISTS has_homework,
  DROP COLUMN IF EXISTS homework_trainee_ids,
  DROP COLUMN IF EXISTS homework_details,
  DROP COLUMN IF EXISTS homework_per_trainee;
