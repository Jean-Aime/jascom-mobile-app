/*
# JACOM CONNECT — Job Seeker Profile Tables

## Overview
Extends the profiles table with additional personal/professional fields
and creates five new tables for education, work experience, skills,
certificates, and portfolio links. These tables support the complete
Job Seeker module: multi-step profile setup, CV/resume management,
and career tracking.

## Modified Tables

### profiles (extended)
New columns added:
- `cover_photo_url` (text, nullable) — optional cover photo
- `first_name` (text, nullable) — extracted for granular display
- `last_name` (text, nullable) — extracted for granular display
- `date_of_birth` (date, nullable)
- `gender` (text, nullable) — 'male', 'female', 'other'
- `nationality` (text, nullable)
- `country` (text, nullable)
- `province` (text, nullable) — province/state
- `district` (text, nullable)
- `sector` (text, nullable)
- `address` (text, nullable) — current street address
- `alt_phone` (text, nullable) — alternative phone number
- `preferred_contact` (text, nullable, default 'email') — 'email', 'phone', 'alt_phone'
- `professional_title` (text, nullable) — e.g. "Senior React Developer"
- `years_of_experience` (integer, nullable)
- `employment_status` (text, nullable) — 'employed', 'unemployed', 'freelance', 'student'
- `preferred_job_type` (text, nullable) — 'full_time', 'part_time', 'contract', 'temporary', 'internship'
- `preferred_work_mode` (text, nullable) — 'remote', 'hybrid', 'onsite'
- `salary_expectation_min` (integer, nullable)
- `salary_expectation_max` (integer, nullable)
- `salary_currency` (text, nullable, default 'USD')
- `cv_url` (text, nullable) — uploaded CV/resume file URL
- `profile_completion` (integer, default 0) — 0-100 percentage
- `portfolio_website` (text, nullable)
- `github_url` (text, nullable)
- `linkedin_url` (text, nullable)
- `behance_url` (text, nullable)
- `dribbble_url` (text, nullable)
- `personal_website` (text, nullable)

## New Tables

### education
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `institution` (text, not null)
- `degree` (text, not null)
- `field_of_study` (text, nullable)
- `start_date` (date, nullable)
- `end_date` (date, nullable)
- `is_current` (boolean, default false) — currently studying
- `description` (text, nullable)
- `created_at` / `updated_at` (timestamptz)

### work_experience
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `company` (text, not null)
- `position` (text, not null)
- `employment_type` (text, nullable) — 'full_time', 'part_time', 'contract', 'internship'
- `start_date` (date, nullable)
- `end_date` (date, nullable)
- `is_current` (boolean, default false) — current job
- `responsibilities` (text, nullable)
- `achievements` (text, nullable)
- `created_at` / `updated_at` (timestamptz)

### user_skills
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `name` (text, not null) — skill name
- `level` (text, default 'intermediate') — 'beginner', 'intermediate', 'advanced', 'expert'
- `is_primary` (boolean, default false) — primary vs secondary skill
- `created_at` (timestamptz)
- UNIQUE (user_id, name) to prevent duplicate skills

### certificates
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `title` (text, not null) — certificate name
- `issuing_organization` (text, not null)
- `issue_date` (date, nullable)
- `expiration_date` (date, nullable)
- `credential_id` (text, nullable)
- `file_url` (text, nullable) — uploaded certificate file
- `created_at` / `updated_at` (timestamptz)

## Security
- All new tables: RLS enabled, owner-scoped CRUD (user_id = auth.uid()).
- profiles: existing SELECT-all policy preserved; UPDATE-own preserved.
- All new tables use DEFAULT auth.uid() on user_id for seamless inserts.

## Notes
1. Uses ALTER TABLE ADD COLUMN IF NOT EXISTS for idempotent profile extension.
2. UNIQUE constraint on user_skills(user_id, name) prevents duplicate skills.
3. CASCADE on user_id FK means deleting an auth user removes their data.
4. updated_at triggers added to education, work_experience, certificates.
5. Indexes on user_id for all new tables.
*/

-- Extend profiles table with additional columns
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cover_photo_url text;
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
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS years_of_experience integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS employment_status text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_job_type text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS preferred_work_mode text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_expectation_min integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_expectation_max integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS salary_currency text DEFAULT 'USD';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS cv_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profile_completion integer NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_website text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS github_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS linkedin_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS behance_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS dribbble_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS personal_website text;

-- Education table
CREATE TABLE IF NOT EXISTS education (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  institution text NOT NULL,
  degree text NOT NULL,
  field_of_study text,
  start_date date,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE education ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "education_select_own" ON education;
CREATE POLICY "education_select_own" ON education FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "education_insert_own" ON education;
CREATE POLICY "education_insert_own" ON education FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "education_update_own" ON education;
CREATE POLICY "education_update_own" ON education FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "education_delete_own" ON education;
CREATE POLICY "education_delete_own" ON education FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Work experience table
CREATE TABLE IF NOT EXISTS work_experience (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  company text NOT NULL,
  position text NOT NULL,
  employment_type text,
  start_date date,
  end_date date,
  is_current boolean NOT NULL DEFAULT false,
  responsibilities text,
  achievements text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE work_experience ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "experience_select_own" ON work_experience;
CREATE POLICY "experience_select_own" ON work_experience FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "experience_insert_own" ON work_experience;
CREATE POLICY "experience_insert_own" ON work_experience FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "experience_update_own" ON work_experience;
CREATE POLICY "experience_update_own" ON work_experience FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "experience_delete_own" ON work_experience;
CREATE POLICY "experience_delete_own" ON work_experience FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- User skills table
CREATE TABLE IF NOT EXISTS user_skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  level text NOT NULL DEFAULT 'intermediate',
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

ALTER TABLE user_skills ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "skills_select_own" ON user_skills;
CREATE POLICY "skills_select_own" ON user_skills FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "skills_insert_own" ON user_skills;
CREATE POLICY "skills_insert_own" ON user_skills FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skills_update_own" ON user_skills;
CREATE POLICY "skills_update_own" ON user_skills FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "skills_delete_own" ON user_skills;
CREATE POLICY "skills_delete_own" ON user_skills FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Certificates table
CREATE TABLE IF NOT EXISTS certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  issuing_organization text NOT NULL,
  issue_date date,
  expiration_date date,
  credential_id text,
  file_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "certificates_select_own" ON certificates;
CREATE POLICY "certificates_select_own" ON certificates FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "certificates_insert_own" ON certificates;
CREATE POLICY "certificates_insert_own" ON certificates FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "certificates_update_own" ON certificates;
CREATE POLICY "certificates_update_own" ON certificates FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "certificates_delete_own" ON certificates;
CREATE POLICY "certificates_delete_own" ON certificates FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Triggers for updated_at on new tables
DROP TRIGGER IF EXISTS education_updated_at ON education;
CREATE TRIGGER education_updated_at BEFORE UPDATE ON education
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS work_experience_updated_at ON work_experience;
CREATE TRIGGER work_experience_updated_at BEFORE UPDATE ON work_experience
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS certificates_updated_at ON certificates;
CREATE TRIGGER certificates_updated_at BEFORE UPDATE ON certificates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_education_user_id ON education(user_id);
CREATE INDEX IF NOT EXISTS idx_work_experience_user_id ON work_experience(user_id);
CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
CREATE INDEX IF NOT EXISTS idx_certificates_user_id ON certificates(user_id);

-- Add unique constraint on job_applications to prevent duplicate applications
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'unique_job_application'
  ) THEN
    ALTER TABLE job_applications ADD CONSTRAINT unique_job_application UNIQUE (job_id, applicant_id);
  END IF;
END $$;

-- Add deadline column to jobs
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS deadline date;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS benefits text[] NOT NULL DEFAULT '{}';

-- Extend bookmarks to support company target type
-- The existing review_target_type enum only has 'job', 'service', 'company', 'user'
-- Bookmarks already uses review_target_type with CHECK constraint IN ('job', 'service')
-- We need to allow 'company' as well
DO $$ BEGIN
  ALTER TABLE bookmarks DROP CONSTRAINT IF EXISTS bookmarks_target_type_check;
  ALTER TABLE bookmarks ADD CONSTRAINT bookmarks_target_type_check
    CHECK (target_type IN ('job', 'service', 'company'));
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

-- Add recently_viewed_jobs table
CREATE TABLE IF NOT EXISTS job_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);

ALTER TABLE job_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "job_views_select_own" ON job_views;
CREATE POLICY "job_views_select_own" ON job_views FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_views_insert_own" ON job_views;
CREATE POLICY "job_views_insert_own" ON job_views FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_views_delete_own" ON job_views;
CREATE POLICY "job_views_delete_own" ON job_views FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_job_views_user_id ON job_views(user_id);
