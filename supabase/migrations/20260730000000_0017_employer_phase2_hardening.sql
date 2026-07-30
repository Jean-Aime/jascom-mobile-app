/*
# JACOM CONNECT — Employer Phase 2 Hardening (Migration 0017)

## Changes

### 1. jobs.work_mode column
Adds a work_mode text column ('remote' | 'hybrid' | 'onsite').
A trigger keeps is_remote in sync: remote/hybrid → is_remote = true.

### 2. get_personalized_jobs — include work_mode in return type
Redefines the RPC to include the new work_mode column.

### 3. compute_company_completion() function + trigger
Mirrors the profile completion trigger pattern from migration 0011.
Fires on companies AFTER INSERT OR UPDATE.
Scoring: name(10) logo(15) description(15) industry(10) website(10)
         email(10) phone(5) country(5) address(5) mission(5)
         employee_count(5) founded_year(5) = 100 total

### 4. notify_new_application trigger
Fires on job_applications AFTER INSERT.
Inserts a notification for the company owner so employers know
immediately when a candidate applies — without any client-side coupling.

### 5. auto_close_expired_jobs() function
Called by a scheduled Edge Function (or pg_cron if available).
Closes open jobs whose deadline has passed.
*/

-- ─── 1. Add work_mode to jobs ─────────────────────────────────────────────────

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS work_mode text
  CHECK (work_mode IN ('remote', 'hybrid', 'onsite') OR work_mode IS NULL);

-- Backfill existing rows from is_remote
UPDATE jobs SET work_mode = CASE WHEN is_remote THEN 'remote' ELSE 'onsite' END
WHERE work_mode IS NULL;

-- Trigger: keep is_remote in sync with work_mode
CREATE OR REPLACE FUNCTION sync_is_remote()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.work_mode IS NOT NULL THEN
    NEW.is_remote := NEW.work_mode IN ('remote', 'hybrid');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_is_remote ON jobs;
CREATE TRIGGER trg_sync_is_remote
  BEFORE INSERT OR UPDATE OF work_mode ON jobs
  FOR EACH ROW EXECUTE FUNCTION sync_is_remote();

-- ─── 2. Update get_personalized_jobs to include work_mode ─────────────────────

DROP FUNCTION IF EXISTS get_personalized_jobs(uuid, integer);

CREATE OR REPLACE FUNCTION get_personalized_jobs(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS TABLE (
  id                 uuid,
  company_id         uuid,
  title              text,
  description        text,
  requirements       text[],
  skills             text[],
  job_type           job_type,
  salary_min         integer,
  salary_max         integer,
  currency           text,
  location           text,
  latitude           double precision,
  longitude          double precision,
  is_remote          boolean,
  work_mode          text,
  status             job_status,
  view_count         integer,
  application_count  integer,
  created_at         timestamptz,
  updated_at         timestamptz,
  deadline           date,
  benefits           text[],
  department         text,
  experience_level   text,
  num_positions      integer,
  required_documents text[],
  qualifications     text[],
  responsibilities   text[],
  match_score        integer
) AS $$
DECLARE
  v_user_skills       text[];
  v_pref_job_types    text[];
  v_pref_arrangements text[];
  v_applied_job_ids   uuid[];
BEGIN
  SELECT array_agg(lower(name)) INTO v_user_skills
  FROM user_skills WHERE user_id = p_user_id;
  v_user_skills := COALESCE(v_user_skills, '{}');

  SELECT
    COALESCE(preferred_job_types, '{}'),
    COALESCE(preferred_work_arrangements, '{}')
  INTO v_pref_job_types, v_pref_arrangements
  FROM job_preferences WHERE user_id = p_user_id;

  v_pref_job_types    := COALESCE(v_pref_job_types, '{}');
  v_pref_arrangements := COALESCE(v_pref_arrangements, '{}');

  SELECT array_agg(job_id) INTO v_applied_job_ids
  FROM job_applications WHERE applicant_id = p_user_id;
  v_applied_job_ids := COALESCE(v_applied_job_ids, '{}');

  RETURN QUERY
  SELECT
    j.id, j.company_id, j.title, j.description, j.requirements, j.skills,
    j.job_type, j.salary_min, j.salary_max, j.currency, j.location,
    j.latitude, j.longitude, j.is_remote, j.work_mode, j.status,
    j.view_count, j.application_count, j.created_at, j.updated_at,
    j.deadline, j.benefits, j.department, j.experience_level,
    j.num_positions, j.required_documents, j.qualifications, j.responsibilities,
    (
      LEAST(
        (SELECT COUNT(*)::integer * 10 FROM unnest(j.skills) AS js
         WHERE lower(js) = ANY(v_user_skills)), 60
      )
      + CASE WHEN j.job_type::text = ANY(v_pref_job_types) THEN 20 ELSE 0 END
      + CASE
          WHEN j.work_mode = 'remote'  AND 'remote'  = ANY(v_pref_arrangements) THEN 20
          WHEN j.work_mode = 'hybrid'  AND 'hybrid'  = ANY(v_pref_arrangements) THEN 15
          WHEN j.work_mode = 'onsite'  AND 'onsite'  = ANY(v_pref_arrangements) THEN 10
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

-- ─── 3. Company completion trigger ───────────────────────────────────────────

CREATE OR REPLACE FUNCTION compute_company_completion()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_score integer := 0;
BEGIN
  IF NEW.name IS NOT NULL AND length(trim(NEW.name)) > 0 THEN v_score := v_score + 10; END IF;
  IF NEW.logo_url IS NOT NULL THEN v_score := v_score + 15; END IF;
  IF NEW.description IS NOT NULL AND length(trim(NEW.description)) >= 50 THEN v_score := v_score + 15; END IF;
  IF NEW.industry IS NOT NULL AND length(trim(NEW.industry)) > 0 THEN v_score := v_score + 10; END IF;
  IF NEW.website IS NOT NULL AND length(trim(NEW.website)) > 0 THEN v_score := v_score + 10; END IF;
  IF NEW.email IS NOT NULL AND length(trim(NEW.email)) > 0 THEN v_score := v_score + 10; END IF;
  IF NEW.phone IS NOT NULL AND length(trim(NEW.phone)) > 0 THEN v_score := v_score + 5; END IF;
  IF NEW.country IS NOT NULL AND length(trim(NEW.country)) > 0 THEN v_score := v_score + 5; END IF;
  IF NEW.address IS NOT NULL AND length(trim(NEW.address)) > 0 THEN v_score := v_score + 5; END IF;
  IF NEW.mission IS NOT NULL AND length(trim(NEW.mission)) > 0 THEN v_score := v_score + 5; END IF;
  IF NEW.employee_count IS NOT NULL THEN v_score := v_score + 5; END IF;
  IF NEW.founded_year IS NOT NULL THEN v_score := v_score + 5; END IF;

  NEW.profile_completion := LEAST(v_score, 100);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_company_completion ON companies;
CREATE TRIGGER trg_company_completion
  BEFORE INSERT OR UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION compute_company_completion();

-- Backfill existing companies
UPDATE companies SET updated_at = now() WHERE true;

-- ─── 4. Notify employer on new application ────────────────────────────────────

CREATE OR REPLACE FUNCTION notify_new_application()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_job_title   text;
  v_owner_id    uuid;
  v_applicant   text;
BEGIN
  -- Get job title and company owner
  SELECT j.title, c.owner_id
  INTO v_job_title, v_owner_id
  FROM jobs j
  JOIN companies c ON c.id = j.company_id
  WHERE j.id = NEW.job_id;

  -- Get applicant name
  SELECT full_name INTO v_applicant
  FROM profiles WHERE id = NEW.applicant_id;

  IF v_owner_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, body, data, category, priority, is_read)
    VALUES (
      v_owner_id,
      'new_application',
      'New Application Received',
      COALESCE(v_applicant, 'A candidate') || ' applied for ' || COALESCE(v_job_title, 'your job'),
      jsonb_build_object(
        'job_id',         NEW.job_id,
        'application_id', NEW.id,
        'applicant_id',   NEW.applicant_id
      ),
      'jobs',
      'normal',
      false
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_new_application ON job_applications;
CREATE TRIGGER trg_notify_new_application
  AFTER INSERT ON job_applications
  FOR EACH ROW EXECUTE FUNCTION notify_new_application();

-- ─── 5. Auto-close expired jobs function ─────────────────────────────────────
-- Called by a scheduled Edge Function or pg_cron.

CREATE OR REPLACE FUNCTION auto_close_expired_jobs()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE jobs
  SET status = 'closed', updated_at = now()
  WHERE status = 'open'
    AND deadline IS NOT NULL
    AND deadline < CURRENT_DATE;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION auto_close_expired_jobs() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION auto_close_expired_jobs() TO service_role;

-- ─── 6. Add category and priority columns to notifications if missing ─────────

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'general';
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS priority  text NOT NULL DEFAULT 'normal';

-- Index for fast employer notification lookup
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications(user_id, is_read) WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_jobs_deadline
  ON jobs(deadline) WHERE status = 'open' AND deadline IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_jobs_work_mode ON jobs(work_mode);
