/*
# JACOM CONNECT — Job Seeker Onboarding V2

## Changes
1. profiles: add phone_verified, email_verified, verification_level, availability_status fields
2. New table: job_preferences — preferred industries, categories, job types, locations, salary, availability
3. New table: job_seeker_references — professional references
4. profiles: add professional_summary (long-form), skill_categories (text[])
5. Computed profile_strength view helper (done in app layer, but store the score)

## Verification Levels
- 1 = Registered (email + phone verified)
- 2 = Profile Complete (required fields + CV + education + skills + preferences)
- 3 = Verified Professional (identity + manual admin approval)
- 4 = Premium Professional (future)
*/

-- Add new columns to profiles
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS verification_level integer NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS professional_summary text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS availability_for_work text DEFAULT 'immediate';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS willing_to_relocate boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_industries text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_job_categories text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_locations text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_strength integer NOT NULL DEFAULT 0;

-- Job preferences table (extended preferences for matching)
CREATE TABLE IF NOT EXISTS job_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  preferred_industries text[] NOT NULL DEFAULT '{}',
  preferred_categories text[] NOT NULL DEFAULT '{}',
  preferred_job_types text[] NOT NULL DEFAULT '{}',
  preferred_work_arrangements text[] NOT NULL DEFAULT '{}',
  preferred_locations text[] NOT NULL DEFAULT '{}',
  salary_min integer,
  salary_max integer,
  salary_currency text NOT NULL DEFAULT 'USD',
  availability text NOT NULL DEFAULT 'immediate',
  willing_to_relocate boolean NOT NULL DEFAULT false,
  is_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE job_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "job_prefs_select_own" ON job_preferences;
CREATE POLICY "job_prefs_select_own" ON job_preferences FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_prefs_insert_own" ON job_preferences;
CREATE POLICY "job_prefs_insert_own" ON job_preferences FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_prefs_update_own" ON job_preferences;
CREATE POLICY "job_prefs_update_own" ON job_preferences FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS job_preferences_updated_at ON job_preferences;
CREATE TRIGGER job_preferences_updated_at BEFORE UPDATE ON job_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_job_preferences_user_id ON job_preferences(user_id);

-- Job seeker references table
CREATE TABLE IF NOT EXISTS job_seeker_references (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  company text,
  position text,
  phone text,
  email text,
  relationship text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE job_seeker_references ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "references_select_own" ON job_seeker_references;
CREATE POLICY "references_select_own" ON job_seeker_references FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "references_insert_own" ON job_seeker_references;
CREATE POLICY "references_insert_own" ON job_seeker_references FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "references_update_own" ON job_seeker_references;
CREATE POLICY "references_update_own" ON job_seeker_references FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "references_delete_own" ON job_seeker_references;
CREATE POLICY "references_delete_own" ON job_seeker_references FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

DROP TRIGGER IF EXISTS references_updated_at ON job_seeker_references;
CREATE TRIGGER references_updated_at BEFORE UPDATE ON job_seeker_references
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_references_user_id ON job_seeker_references(user_id);

-- Update handle_new_user trigger to capture role, first_name, last_name, phone from metadata
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (
    id, email, full_name, first_name, last_name, phone, role
  ) VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'phone', NULL),
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'job_seeker')
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    phone = EXCLUDED.phone,
    role = EXCLUDED.role;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to compute and update profile_strength for job seekers
CREATE OR REPLACE FUNCTION compute_job_seeker_strength(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_score integer := 0;
  v_profile profiles%ROWTYPE;
  v_edu_count integer;
  v_skill_count integer;
  v_exp_count integer;
  v_pref_exists boolean;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN 0; END IF;

  -- Account basics (20%)
  IF v_profile.email_verified THEN v_score := v_score + 10; END IF;
  IF v_profile.phone_verified THEN v_score := v_score + 10; END IF;

  -- Personal info (15%)
  IF v_profile.avatar_url IS NOT NULL THEN v_score := v_score + 5; END IF;
  IF v_profile.date_of_birth IS NOT NULL THEN v_score := v_score + 3; END IF;
  IF v_profile.nationality IS NOT NULL THEN v_score := v_score + 2; END IF;
  IF v_profile.country IS NOT NULL THEN v_score := v_score + 5; END IF;

  -- Professional info (20%)
  IF v_profile.professional_title IS NOT NULL AND v_profile.professional_title != '' THEN v_score := v_score + 8; END IF;
  IF v_profile.professional_summary IS NOT NULL AND v_profile.professional_summary != '' THEN v_score := v_score + 7; END IF;
  IF v_profile.years_of_experience IS NOT NULL THEN v_score := v_score + 5; END IF;

  -- Education (15%)
  SELECT COUNT(*) INTO v_edu_count FROM education WHERE user_id = p_user_id;
  IF v_edu_count > 0 THEN v_score := v_score + 15; END IF;

  -- Skills (10%)
  SELECT COUNT(*) INTO v_skill_count FROM user_skills WHERE user_id = p_user_id;
  IF v_skill_count >= 3 THEN v_score := v_score + 10;
  ELSIF v_skill_count > 0 THEN v_score := v_score + 5; END IF;

  -- Work experience (10%)
  SELECT COUNT(*) INTO v_exp_count FROM work_experience WHERE user_id = p_user_id;
  IF v_exp_count > 0 THEN v_score := v_score + 10; END IF;

  -- CV uploaded (5%)
  IF v_profile.cv_url IS NOT NULL THEN v_score := v_score + 5; END IF;

  -- Job preferences (5%)
  SELECT EXISTS(SELECT 1 FROM job_preferences WHERE user_id = p_user_id AND is_completed = true)
    INTO v_pref_exists;
  IF v_pref_exists THEN v_score := v_score + 5; END IF;

  RETURN LEAST(v_score, 100);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to compute verification level
CREATE OR REPLACE FUNCTION compute_verification_level(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  v_profile profiles%ROWTYPE;
  v_edu_count integer;
  v_skill_count integer;
  v_pref_exists boolean;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = p_user_id;
  IF NOT FOUND THEN RETURN 0; END IF;

  -- Level 1: email + phone verified
  IF NOT (v_profile.email_verified AND v_profile.phone_verified) THEN RETURN 0; END IF;

  -- Level 2: profile complete
  SELECT COUNT(*) INTO v_edu_count FROM education WHERE user_id = p_user_id;
  SELECT COUNT(*) INTO v_skill_count FROM user_skills WHERE user_id = p_user_id;
  SELECT EXISTS(SELECT 1 FROM job_preferences WHERE user_id = p_user_id AND is_completed = true)
    INTO v_pref_exists;

  IF v_profile.professional_title IS NOT NULL
    AND v_profile.cv_url IS NOT NULL
    AND v_edu_count > 0
    AND v_skill_count >= 1
    AND v_pref_exists
  THEN
    -- Level 3: admin verified
    IF v_profile.verification_status = 'verified' THEN RETURN 3; END IF;
    RETURN 2;
  END IF;

  RETURN 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
