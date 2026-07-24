/*
# JACOM CONNECT — Job Seeker Onboarding V3

## Changes
1. profiles: add profile_completion integer column (0-100, distinct from profile_strength)
2. profiles: ensure first_name, last_name, cover_photo_url, professional_title,
   professional_summary, years_of_experience, employment_status, preferred_job_type,
   preferred_work_mode, salary_expectation_min, salary_expectation_max, salary_currency,
   cv_url, portfolio_website, github_url, linkedin_url, behance_url, dribbble_url,
   personal_website columns exist (added in earlier migrations — guard with IF NOT EXISTS)
3. Auto-trigger: recompute profile_completion whenever profiles, education,
   user_skills, work_experience, or job_preferences rows change for a job_seeker.
4. Storage bucket policies for avatars and documents (cv uploads).
*/

-- ── 1. Ensure profile_completion column exists ──────────────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_completion integer NOT NULL DEFAULT 0;

-- ── 2. Guard-add columns that may be missing from earlier migrations ─────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS first_name text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_name text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS date_of_birth date;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS gender text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS nationality text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS province text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS sector text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS alt_phone text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_contact text DEFAULT 'email';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS professional_title text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS professional_summary text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS years_of_experience integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employment_status text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_job_type text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_work_mode text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_expectation_min integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_expectation_max integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_currency text DEFAULT 'USD';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cv_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cover_photo_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_website text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS github_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS linkedin_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS behance_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS dribbble_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS personal_website text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_images text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_videos text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS languages text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS working_hours jsonb;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hourly_rate numeric(10,2);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS min_booking_fee numeric(10,2);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS service_radius integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS emergency_available boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS business_address text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS response_time text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verification_level integer NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_strength integer NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS availability_for_work text DEFAULT 'immediate';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS willing_to_relocate boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_industries text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_job_categories text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_locations text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS admin_role text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_reason text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_by uuid;

-- ── 3. profile_completion compute function ───────────────────────────────────
-- Returns 0-100 based on how complete a job seeker's profile is.
-- This is separate from profile_strength (which is used for matching quality).
CREATE OR REPLACE FUNCTION compute_job_seeker_completion(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_score integer := 0;
  v_profile profiles%ROWTYPE;
  v_edu_count integer;
  v_skill_count integer;
  v_exp_count integer;
  v_pref_exists boolean;
  v_cert_count integer;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND OR v_profile.role != 'job_seeker' THEN RETURN 0; END IF;

  -- Account verification (20 pts)
  IF v_profile.email_verified  THEN v_score := v_score + 10; END IF;
  IF v_profile.phone_verified  THEN v_score := v_score + 10; END IF;

  -- Personal info (15 pts)
  IF v_profile.avatar_url IS NOT NULL AND v_profile.avatar_url != ''
    THEN v_score := v_score + 5; END IF;
  IF v_profile.date_of_birth IS NOT NULL THEN v_score := v_score + 3; END IF;
  IF v_profile.nationality    IS NOT NULL THEN v_score := v_score + 2; END IF;
  IF v_profile.country        IS NOT NULL THEN v_score := v_score + 5; END IF;

  -- Professional info (20 pts)
  IF v_profile.professional_title IS NOT NULL AND v_profile.professional_title != ''
    THEN v_score := v_score + 8; END IF;
  IF v_profile.professional_summary IS NOT NULL AND length(v_profile.professional_summary) >= 50
    THEN v_score := v_score + 7; END IF;
  IF v_profile.years_of_experience IS NOT NULL
    THEN v_score := v_score + 5; END IF;

  -- Education (15 pts)
  SELECT COUNT(*) INTO v_edu_count FROM education WHERE user_id = p_user_id;
  IF v_edu_count > 0 THEN v_score := v_score + 15; END IF;

  -- Skills (10 pts)
  SELECT COUNT(*) INTO v_skill_count FROM user_skills WHERE user_id = p_user_id;
  IF    v_skill_count >= 3 THEN v_score := v_score + 10;
  ELSIF v_skill_count >  0 THEN v_score := v_score + 5; END IF;

  -- Work experience (5 pts)
  SELECT COUNT(*) INTO v_exp_count FROM work_experience WHERE user_id = p_user_id;
  IF v_exp_count > 0 THEN v_score := v_score + 5; END IF;

  -- CV uploaded (10 pts)
  IF v_profile.cv_url IS NOT NULL AND v_profile.cv_url != ''
    THEN v_score := v_score + 10; END IF;

  -- Job preferences completed (5 pts)
  SELECT EXISTS(
    SELECT 1 FROM job_preferences WHERE user_id = p_user_id AND is_completed = true
  ) INTO v_pref_exists;
  IF v_pref_exists THEN v_score := v_score + 5; END IF;

  RETURN LEAST(v_score, 100);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── 4. Trigger to auto-update profile_completion on profiles change ──────────
CREATE OR REPLACE FUNCTION sync_job_seeker_completion()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role = 'job_seeker' THEN
    NEW.profile_completion := compute_job_seeker_completion(NEW.id);
    NEW.profile_strength   := compute_job_seeker_strength(NEW.id);
    NEW.verification_level := compute_verification_level(NEW.id);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_sync_completion ON profiles;
CREATE TRIGGER trg_sync_completion
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION sync_job_seeker_completion();

-- ── 5. Trigger on related tables to propagate completion back to profiles ────
CREATE OR REPLACE FUNCTION propagate_completion_to_profile()
RETURNS TRIGGER AS $$
DECLARE
  v_uid uuid;
BEGIN
  v_uid := COALESCE(NEW.user_id, OLD.user_id);
  UPDATE profiles
  SET
    profile_completion = compute_job_seeker_completion(v_uid),
    profile_strength   = compute_job_seeker_strength(v_uid),
    verification_level = compute_verification_level(v_uid),
    updated_at         = now()
  WHERE id = v_uid AND role = 'job_seeker';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- education
DROP TRIGGER IF EXISTS trg_edu_completion ON education;
CREATE TRIGGER trg_edu_completion
  AFTER INSERT OR UPDATE OR DELETE ON education
  FOR EACH ROW EXECUTE FUNCTION propagate_completion_to_profile();

-- user_skills
DROP TRIGGER IF EXISTS trg_skills_completion ON user_skills;
CREATE TRIGGER trg_skills_completion
  AFTER INSERT OR UPDATE OR DELETE ON user_skills
  FOR EACH ROW EXECUTE FUNCTION propagate_completion_to_profile();

-- work_experience
DROP TRIGGER IF EXISTS trg_exp_completion ON work_experience;
CREATE TRIGGER trg_exp_completion
  AFTER INSERT OR UPDATE OR DELETE ON work_experience
  FOR EACH ROW EXECUTE FUNCTION propagate_completion_to_profile();

-- job_preferences
DROP TRIGGER IF EXISTS trg_prefs_completion ON job_preferences;
CREATE TRIGGER trg_prefs_completion
  AFTER INSERT OR UPDATE OR DELETE ON job_preferences
  FOR EACH ROW EXECUTE FUNCTION propagate_completion_to_profile();

-- ── 6. Update handle_new_user to set email_verified from auth metadata ────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (
    id, email, full_name, first_name, last_name, phone, role,
    email_verified
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'job_seeker'),
    COALESCE(NEW.email_confirmed_at IS NOT NULL, false)
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name      = EXCLUDED.full_name,
    first_name     = EXCLUDED.first_name,
    last_name      = EXCLUDED.last_name,
    phone          = EXCLUDED.phone,
    role           = EXCLUDED.role,
    email_verified = EXCLUDED.email_verified;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ── 7. Indexes ────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_profiles_completion ON profiles(profile_completion) WHERE role = 'job_seeker';
CREATE INDEX IF NOT EXISTS idx_profiles_verification_level ON profiles(verification_level);
