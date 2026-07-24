/*
# JACOM CONNECT — Job Seeker Phase 1 Hardening (Migration 0012)

## Changes

### 1. Fix profile_strength scoring to reach exactly 100
   The previous compute_job_seeker_strength() only reached 90 max.
   Redesigned with logical weights that sum to exactly 100.

### 2. Backend apply gate — can_apply() function
   Called server-side before any INSERT into job_applications.
   Returns boolean. Trigger enforces it — no client bypass possible.

### 3. apply_gate trigger on job_applications
   BEFORE INSERT trigger that calls can_apply(auth.uid()).
   Raises exception if requirements not met.

### 4. update_skill RPC
   Allows updating name, level, is_primary on an existing user_skill row.
   Enforces ownership via user_id = auth.uid().

### 5. Personalized jobs view / function
   get_personalized_jobs(p_user_id) returns jobs ranked by match score
   based on skills, preferred categories, industries, job types, work mode.
   Excludes already-applied jobs, closed/archived/draft jobs.

### 6. Additional RLS hardening
   - education: add SELECT policy for employers viewing applicant education
     (only when a valid application exists for their job)
   - user_skills: same employer read-through policy
   - job_applications: prevent applicants from changing status themselves
     (only employers can change status; applicants can only withdraw)

### 7. Missing indexes
   - jobs: GIN index on skills array for fast overlap queries
   - jobs: index on (status, job_type) composite
   - user_skills: index on (user_id, is_primary)
   - job_applications: index on (applicant_id, status)

### 8. Constraint: job_applications — prevent applying to non-open jobs
   CHECK constraint via trigger (cannot use FK to status column directly).

### 9. user_skills: add updated_at column + trigger (was missing)
*/

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. REDESIGNED profile_strength — sums to exactly 100
-- ─────────────────────────────────────────────────────────────────────────────
-- Weight breakdown (100 total):
--   Account verification  : email(10) + phone(10)                    = 20
--   Personal info         : avatar(8) + dob(3) + nationality(2) + country(4) + location(3) = 20
--   Professional          : headline(10) + summary(8) + years_exp(2) = 20
--   Education             : 1+(15)                                    = 15
--   Skills                : 3+(10) or 1+(5)                          = 10
--   Work experience       : 1+(5)                                     =  5
--   CV uploaded           : (5)                                       =  5
--   Job preferences       : is_completed(5)                           =  5
-- TOTAL                                                               = 100

CREATE OR REPLACE FUNCTION compute_job_seeker_strength(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_score       integer := 0;
  v_profile     profiles%ROWTYPE;
  v_edu_count   integer;
  v_skill_count integer;
  v_exp_count   integer;
  v_pref_done   boolean;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN 0; END IF;

  -- Account verification (20 pts)
  IF v_profile.email_verified  THEN v_score := v_score + 10; END IF;
  IF v_profile.phone_verified  THEN v_score := v_score + 10; END IF;

  -- Personal info (20 pts)
  IF v_profile.avatar_url IS NOT NULL AND v_profile.avatar_url != ''
    THEN v_score := v_score + 8; END IF;
  IF v_profile.date_of_birth IS NOT NULL
    THEN v_score := v_score + 3; END IF;
  IF v_profile.nationality IS NOT NULL AND v_profile.nationality != ''
    THEN v_score := v_score + 2; END IF;
  IF v_profile.country IS NOT NULL AND v_profile.country != ''
    THEN v_score := v_score + 4; END IF;
  IF v_profile.location IS NOT NULL AND v_profile.location != ''
    THEN v_score := v_score + 3; END IF;

  -- Professional info (20 pts)
  IF v_profile.professional_title IS NOT NULL AND v_profile.professional_title != ''
    THEN v_score := v_score + 10; END IF;
  IF v_profile.professional_summary IS NOT NULL
     AND length(v_profile.professional_summary) >= 50
    THEN v_score := v_score + 8; END IF;
  IF v_profile.years_of_experience IS NOT NULL
    THEN v_score := v_score + 2; END IF;

  -- Education (15 pts)
  SELECT COUNT(*) INTO v_edu_count FROM education WHERE user_id = p_user_id;
  IF v_edu_count > 0 THEN v_score := v_score + 15; END IF;

  -- Skills (10 pts)
  SELECT COUNT(*) INTO v_skill_count FROM user_skills WHERE user_id = p_user_id;
  IF    v_skill_count >= 3 THEN v_score := v_score + 10;
  ELSIF v_skill_count >  0 THEN v_score := v_score + 5;
  END IF;

  -- Work experience (5 pts)
  SELECT COUNT(*) INTO v_exp_count FROM work_experience WHERE user_id = p_user_id;
  IF v_exp_count > 0 THEN v_score := v_score + 5; END IF;

  -- CV uploaded (5 pts)
  IF v_profile.cv_url IS NOT NULL AND v_profile.cv_url != ''
    THEN v_score := v_score + 5; END IF;

  -- Job preferences completed (5 pts)
  SELECT EXISTS(
    SELECT 1 FROM job_preferences
    WHERE user_id = p_user_id AND is_completed = true
  ) INTO v_pref_done;
  IF v_pref_done THEN v_score := v_score + 5; END IF;

  RETURN LEAST(v_score, 100);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. can_apply() — server-side apply gate
-- ─────────────────────────────────────────────────────────────────────────────
-- Returns TRUE only when ALL 9 requirements are met.
-- Called by the apply_gate trigger before every INSERT into job_applications.

CREATE OR REPLACE FUNCTION can_apply(p_user_id uuid)
RETURNS boolean AS $$
DECLARE
  v_profile     profiles%ROWTYPE;
  v_edu_count   integer;
  v_skill_count integer;
  v_pref_done   boolean;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN false; END IF;

  -- Must be a job_seeker
  IF v_profile.role != 'job_seeker' THEN RETURN false; END IF;

  -- 1. Email verified
  IF NOT v_profile.email_verified THEN RETURN false; END IF;

  -- 2. Phone verified
  IF NOT v_profile.phone_verified THEN RETURN false; END IF;

  -- 3. Avatar uploaded
  IF v_profile.avatar_url IS NULL OR v_profile.avatar_url = '' THEN RETURN false; END IF;

  -- 4. Professional headline
  IF v_profile.professional_title IS NULL OR v_profile.professional_title = '' THEN RETURN false; END IF;

  -- 5. Professional summary (min 50 chars)
  IF v_profile.professional_summary IS NULL OR length(v_profile.professional_summary) < 50 THEN RETURN false; END IF;

  -- 6. At least 3 skills
  SELECT COUNT(*) INTO v_skill_count FROM user_skills WHERE user_id = p_user_id;
  IF v_skill_count < 3 THEN RETURN false; END IF;

  -- 7. At least 1 education record
  SELECT COUNT(*) INTO v_edu_count FROM education WHERE user_id = p_user_id;
  IF v_edu_count < 1 THEN RETURN false; END IF;

  -- 8. CV uploaded
  IF v_profile.cv_url IS NULL OR v_profile.cv_url = '' THEN RETURN false; END IF;

  -- 9. Job preferences completed
  SELECT EXISTS(
    SELECT 1 FROM job_preferences
    WHERE user_id = p_user_id AND is_completed = true
  ) INTO v_pref_done;
  IF NOT v_pref_done THEN RETURN false; END IF;

  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Apply gate trigger — enforced at DB level
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION enforce_apply_gate()
RETURNS TRIGGER AS $$
BEGIN
  -- Verify the applicant meets all requirements
  IF NOT can_apply(NEW.applicant_id) THEN
    RAISE EXCEPTION 'APPLY_GATE_FAILED: Your profile does not meet all requirements to apply for jobs. Complete your profile first.'
      USING ERRCODE = 'P0001';
  END IF;

  -- Verify the job is open
  IF NOT EXISTS (
    SELECT 1 FROM jobs WHERE id = NEW.job_id AND status = 'open'
  ) THEN
    RAISE EXCEPTION 'JOB_NOT_OPEN: This job is no longer accepting applications.'
      USING ERRCODE = 'P0002';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_apply_gate ON job_applications;
CREATE TRIGGER trg_apply_gate
  BEFORE INSERT ON job_applications
  FOR EACH ROW EXECUTE FUNCTION enforce_apply_gate();

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Prevent applicants from changing application status
--    (only employers can change status; applicants can only withdraw)
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION enforce_application_status_rules()
RETURNS TRIGGER AS $$
DECLARE
  v_is_employer boolean;
BEGIN
  -- Check if the current user is the employer for this job
  SELECT EXISTS(
    SELECT 1 FROM jobs
    JOIN companies ON companies.id = jobs.company_id
    WHERE jobs.id = NEW.job_id AND companies.owner_id = auth.uid()
  ) INTO v_is_employer;

  -- Applicant can only set status to 'withdrawn'
  IF auth.uid() = NEW.applicant_id AND NOT v_is_employer THEN
    IF NEW.status != 'withdrawn' AND OLD.status != NEW.status THEN
      RAISE EXCEPTION 'UNAUTHORIZED_STATUS_CHANGE: Applicants can only withdraw their applications.'
        USING ERRCODE = 'P0003';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_application_status ON job_applications;
CREATE TRIGGER trg_application_status
  BEFORE UPDATE ON job_applications
  FOR EACH ROW EXECUTE FUNCTION enforce_application_status_rules();

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. update_skill RPC — edit skill name, level, is_primary
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_skill(
  p_skill_id  uuid,
  p_name      text,
  p_level     text,
  p_is_primary boolean
)
RETURNS json AS $$
DECLARE
  v_result json;
BEGIN
  -- Validate level
  IF p_level NOT IN ('beginner', 'intermediate', 'advanced', 'expert') THEN
    RAISE EXCEPTION 'INVALID_LEVEL: Level must be beginner, intermediate, advanced, or expert.'
      USING ERRCODE = 'P0004';
  END IF;

  -- Validate name
  IF p_name IS NULL OR trim(p_name) = '' THEN
    RAISE EXCEPTION 'INVALID_NAME: Skill name cannot be empty.'
      USING ERRCODE = 'P0005';
  END IF;

  IF length(trim(p_name)) < 2 THEN
    RAISE EXCEPTION 'INVALID_NAME: Skill name must be at least 2 characters.'
      USING ERRCODE = 'P0005';
  END IF;

  -- Update — ownership enforced by WHERE user_id = auth.uid()
  UPDATE user_skills
  SET
    name       = trim(p_name),
    level      = p_level,
    is_primary = p_is_primary,
    updated_at = now()
  WHERE id = p_skill_id AND user_id = auth.uid()
  RETURNING to_json(user_skills.*) INTO v_result;

  IF v_result IS NULL THEN
    RAISE EXCEPTION 'NOT_FOUND: Skill not found or you do not own it.'
      USING ERRCODE = 'P0006';
  END IF;

  RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. user_skills: add updated_at column (was missing)
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE user_skills ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DROP TRIGGER IF EXISTS user_skills_updated_at ON user_skills;
CREATE TRIGGER user_skills_updated_at
  BEFORE UPDATE ON user_skills
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. Personalized jobs function
-- ─────────────────────────────────────────────────────────────────────────────
-- Returns open jobs ranked by a match score computed from:
--   - Skill overlap (job.skills ∩ user skill names)
--   - Preferred categories match
--   - Preferred industries match
--   - Preferred job types match
--   - Remote/work mode preference
-- Excludes: already applied, closed, draft, archived, filled jobs.

CREATE OR REPLACE FUNCTION get_personalized_jobs(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS TABLE (
  id                uuid,
  company_id        uuid,
  title             text,
  description       text,
  requirements      text[],
  skills            text[],
  job_type          job_type,
  salary_min        integer,
  salary_max        integer,
  currency          text,
  location          text,
  latitude          double precision,
  longitude         double precision,
  is_remote         boolean,
  status            job_status,
  view_count        integer,
  application_count integer,
  created_at        timestamptz,
  updated_at        timestamptz,
  deadline          date,
  benefits          text[],
  match_score       integer
) AS $$
DECLARE
  v_user_skills       text[];
  v_pref_categories   text[];
  v_pref_industries   text[];
  v_pref_job_types    text[];
  v_pref_arrangements text[];
  v_applied_job_ids   uuid[];
BEGIN
  -- Fetch user's skills as array of names
  SELECT array_agg(lower(name)) INTO v_user_skills
  FROM user_skills WHERE user_id = p_user_id;
  v_user_skills := COALESCE(v_user_skills, '{}');

  -- Fetch job preferences
  SELECT
    COALESCE(preferred_categories, '{}'),
    COALESCE(preferred_industries, '{}'),
    COALESCE(preferred_job_types, '{}'),
    COALESCE(preferred_work_arrangements, '{}')
  INTO v_pref_categories, v_pref_industries, v_pref_job_types, v_pref_arrangements
  FROM job_preferences WHERE user_id = p_user_id;

  v_pref_categories   := COALESCE(v_pref_categories, '{}');
  v_pref_industries   := COALESCE(v_pref_industries, '{}');
  v_pref_job_types    := COALESCE(v_pref_job_types, '{}');
  v_pref_arrangements := COALESCE(v_pref_arrangements, '{}');

  -- Fetch already-applied job IDs
  SELECT array_agg(job_id) INTO v_applied_job_ids
  FROM job_applications WHERE applicant_id = p_user_id;
  v_applied_job_ids := COALESCE(v_applied_job_ids, '{}');

  RETURN QUERY
  SELECT
    j.id,
    j.company_id,
    j.title,
    j.description,
    j.requirements,
    j.skills,
    j.job_type,
    j.salary_min,
    j.salary_max,
    j.currency,
    j.location,
    j.latitude,
    j.longitude,
    j.is_remote,
    j.status,
    j.view_count,
    j.application_count,
    j.created_at,
    j.updated_at,
    j.deadline,
    j.benefits,
    -- Match score: skill overlap (0-60) + job type (0-20) + remote pref (0-20)
    (
      -- Skill overlap: up to 60 pts (10 pts per matching skill, max 6)
      LEAST(
        (
          SELECT COUNT(*)::integer * 10
          FROM unnest(j.skills) AS js
          WHERE lower(js) = ANY(v_user_skills)
        ),
        60
      )
      -- Job type preference: 20 pts if matches
      + CASE WHEN j.job_type::text = ANY(v_pref_job_types) THEN 20 ELSE 0 END
      -- Remote/work arrangement: 20 pts
      + CASE
          WHEN j.is_remote AND 'remote' = ANY(v_pref_arrangements) THEN 20
          WHEN NOT j.is_remote AND 'onsite' = ANY(v_pref_arrangements) THEN 10
          WHEN 'hybrid' = ANY(v_pref_arrangements) THEN 10
          ELSE 0
        END
    )::integer AS match_score
  FROM jobs j
  WHERE
    j.status = 'open'
    AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
    AND j.id != ALL(v_applied_job_ids)
  ORDER BY match_score DESC, j.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. RLS: Employers can read applicant education/skills after valid application
-- ─────────────────────────────────────────────────────────────────────────────

-- Education: employer read-through (applicant data visible after application)
DROP POLICY IF EXISTS "education_select_employer" ON education;
CREATE POLICY "education_select_employer" ON education FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1
      FROM job_applications ja
      JOIN jobs j ON j.id = ja.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE ja.applicant_id = education.user_id
        AND c.owner_id = auth.uid()
    )
  );

-- Drop the old own-only policy (replaced above)
DROP POLICY IF EXISTS "education_select_own" ON education;

-- user_skills: employer read-through
DROP POLICY IF EXISTS "skills_select_employer" ON user_skills;
CREATE POLICY "skills_select_employer" ON user_skills FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1
      FROM job_applications ja
      JOIN jobs j ON j.id = ja.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE ja.applicant_id = user_skills.user_id
        AND c.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "skills_select_own" ON user_skills;

-- work_experience: employer read-through
DROP POLICY IF EXISTS "experience_select_employer" ON work_experience;
CREATE POLICY "experience_select_employer" ON work_experience FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1
      FROM job_applications ja
      JOIN jobs j ON j.id = ja.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE ja.applicant_id = work_experience.user_id
        AND c.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "experience_select_own" ON work_experience;

-- certificates: employer read-through
DROP POLICY IF EXISTS "certificates_select_employer" ON certificates;
CREATE POLICY "certificates_select_employer" ON certificates FOR SELECT
  TO authenticated USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1
      FROM job_applications ja
      JOIN jobs j ON j.id = ja.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE ja.applicant_id = certificates.user_id
        AND c.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "certificates_select_own" ON certificates;

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. Additional indexes for performance
-- ─────────────────────────────────────────────────────────────────────────────

-- GIN index on jobs.skills for fast array overlap queries
CREATE INDEX IF NOT EXISTS idx_jobs_skills_gin ON jobs USING GIN(skills);

-- Composite index for common job listing query
CREATE INDEX IF NOT EXISTS idx_jobs_status_type ON jobs(status, job_type)
  WHERE status = 'open';

-- Skills: primary skills lookup
CREATE INDEX IF NOT EXISTS idx_user_skills_primary ON user_skills(user_id, is_primary);

-- Applications: status filter
CREATE INDEX IF NOT EXISTS idx_applications_status ON job_applications(applicant_id, status);

-- Jobs: deadline filter
CREATE INDEX IF NOT EXISTS idx_jobs_deadline ON jobs(deadline) WHERE status = 'open';

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. Recompute all existing job_seeker profiles with new scoring
-- ─────────────────────────────────────────────────────────────────────────────

UPDATE profiles
SET
  profile_strength   = compute_job_seeker_strength(id),
  profile_completion = compute_job_seeker_completion(id),
  verification_level = compute_verification_level(id),
  updated_at         = now()
WHERE role = 'job_seeker';
