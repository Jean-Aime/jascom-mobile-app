/*
# JACOM CONNECT — Employer Module Tables

## Overview
Extends the companies table with additional profile fields and creates three
new tables for interview scheduling, company verification documents, and
candidate bookmarks. These support the complete Employer Module: company
profile management, verification, job posting, applicant tracking, interview
scheduling, and candidate bookmarking.

## Modified Tables

### companies (extended)
New columns added:
- `cover_photo_url` (text, nullable) — company cover image
- `founded_year` (integer, nullable) — year company was founded
- `mission` (text, nullable) — company mission statement
- `vision` (text, nullable) — company vision statement
- `email` (text, nullable) — company contact email
- `phone` (text, nullable) — company contact phone
- `country` (text, nullable)
- `province` (text, nullable) — province/state
- `district` (text, nullable)
- `sector` (text, nullable)
- `address` (text, nullable) — street address
- `twitter_url` (text, nullable)
- `linkedin_url` (text, nullable)
- `facebook_url` (text, nullable)
- `instagram_url` (text, nullable)
- `profile_completion` (integer, default 0) — 0-100 percentage

## New Tables

### company_verification_docs
- `id` (uuid, PK)
- `company_id` (uuid, FK → companies, NOT NULL)
- `doc_type` (text, not null) — 'business_registration', 'tax_certificate', 'company_license', 'other'
- `file_url` (text, not null) — uploaded document URL
- `created_at` (timestamptz)
- RLS: only company owner can CRUD

### interviews
- `id` (uuid, PK)
- `application_id` (uuid, FK → job_applications, NOT NULL)
- `employer_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `candidate_id` (uuid, FK → auth.users, NOT NULL)
- `scheduled_date` (date, not null)
- `scheduled_time` (time, not null)
- `interview_type` (text, not null) — 'video', 'phone', 'in_person'
- `meeting_link` (text, nullable)
- `notes` (text, nullable)
- `status` (text, default 'scheduled') — 'scheduled', 'completed', 'cancelled', 'no_show'
- `created_at` / `updated_at` (timestamptz)
- RLS: employer and candidate can read; employer can insert/update

### candidate_bookmarks
- `id` (uuid, PK)
- `employer_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `candidate_id` (uuid, FK → auth.users, NOT NULL)
- `notes` (text, nullable)
- `created_at` (timestamptz)
- UNIQUE (employer_id, candidate_id) to prevent duplicates
- RLS: only employer can CRUD their own bookmarks

## Security
- All new tables: RLS enabled with owner-scoped CRUD.
- company_verification_docs: scoped through company ownership.
- interviews: both employer and candidate can read; employer can write.
- candidate_bookmarks: employer-only access.

## Notes
1. Uses ALTER TABLE ADD COLUMN IF NOT EXISTS for idempotent company extension.
2. UNIQUE constraint on candidate_bookmarks prevents saving same candidate twice.
3. CASCADE on company_id FK for verification docs.
4. updated_at trigger added to interviews.
5. Indexes on all foreign key columns.
*/

-- Extend companies table
ALTER TABLE companies ADD COLUMN IF NOT EXISTS cover_photo_url text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS founded_year integer;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS mission text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS vision text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS country text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS province text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS sector text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS twitter_url text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS linkedin_url text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS facebook_url text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS instagram_url text;
ALTER TABLE companies ADD COLUMN IF NOT EXISTS profile_completion integer NOT NULL DEFAULT 0;

-- Company verification documents
CREATE TABLE IF NOT EXISTS company_verification_docs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  doc_type text NOT NULL,
  file_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE company_verification_docs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "verify_docs_select_own" ON company_verification_docs;
CREATE POLICY "verify_docs_select_own" ON company_verification_docs FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = company_verification_docs.company_id AND companies.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "verify_docs_insert_own" ON company_verification_docs;
CREATE POLICY "verify_docs_insert_own" ON company_verification_docs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = company_verification_docs.company_id AND companies.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "verify_docs_delete_own" ON company_verification_docs;
CREATE POLICY "verify_docs_delete_own" ON company_verification_docs FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = company_verification_docs.company_id AND companies.owner_id = auth.uid())
  );

-- Interviews table
CREATE TABLE IF NOT EXISTS interviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  employer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_date date NOT NULL,
  scheduled_time time NOT NULL,
  interview_type text NOT NULL DEFAULT 'video',
  meeting_link text,
  notes text,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE interviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interviews_select_participants" ON interviews;
CREATE POLICY "interviews_select_participants" ON interviews FOR SELECT
  TO authenticated USING (auth.uid() = employer_id OR auth.uid() = candidate_id);

DROP POLICY IF EXISTS "interviews_insert_employer" ON interviews;
CREATE POLICY "interviews_insert_employer" ON interviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = employer_id);

DROP POLICY IF EXISTS "interviews_update_employer" ON interviews;
CREATE POLICY "interviews_update_employer" ON interviews FOR UPDATE
  TO authenticated USING (auth.uid() = employer_id) WITH CHECK (auth.uid() = employer_id);

-- Candidate bookmarks table
CREATE TABLE IF NOT EXISTS candidate_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  candidate_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employer_id, candidate_id)
);

ALTER TABLE candidate_bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "candidate_bookmarks_select_own" ON candidate_bookmarks;
CREATE POLICY "candidate_bookmarks_select_own" ON candidate_bookmarks FOR SELECT
  TO authenticated USING (auth.uid() = employer_id);

DROP POLICY IF EXISTS "candidate_bookmarks_insert_own" ON candidate_bookmarks;
CREATE POLICY "candidate_bookmarks_insert_own" ON candidate_bookmarks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = employer_id);

DROP POLICY IF EXISTS "candidate_bookmarks_delete_own" ON candidate_bookmarks;
CREATE POLICY "candidate_bookmarks_delete_own" ON candidate_bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = employer_id);

-- Triggers
DROP TRIGGER IF EXISTS interviews_updated_at ON interviews;
CREATE TRIGGER interviews_updated_at BEFORE UPDATE ON interviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_company_verification_docs_company_id ON company_verification_docs(company_id);
CREATE INDEX IF NOT EXISTS idx_interviews_employer_id ON interviews(employer_id);
CREATE INDEX IF NOT EXISTS idx_interviews_candidate_id ON interviews(candidate_id);
CREATE INDEX IF NOT EXISTS idx_interviews_application_id ON interviews(application_id);
CREATE INDEX IF NOT EXISTS idx_candidate_bookmarks_employer_id ON candidate_bookmarks(employer_id);

-- Add additional job columns for employer job posting
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS department text;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS experience_level text DEFAULT 'mid';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS num_positions integer NOT NULL DEFAULT 1;
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS required_documents text[] NOT NULL DEFAULT '{}';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS qualifications text[] NOT NULL DEFAULT '{}';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS responsibilities text[] NOT NULL DEFAULT '{}';
