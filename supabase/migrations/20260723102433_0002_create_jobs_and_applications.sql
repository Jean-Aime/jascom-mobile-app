/*
# JACOM CONNECT — Jobs, applications, and skills

## Overview
Creates the jobs and job applications tables. Jobs are posted by companies
(employers). Applications connect job seekers to jobs with a match score
computed by the smart matching engine.

## New Tables

### jobs
- `id` (uuid, PK)
- `company_id` (uuid, FK → companies, NOT NULL)
- `title` (text, not null)
- `description` (text, not null)
- `requirements` (text[], default empty)
- `skills` (text[], default empty)
- `job_type` (enum: full_time, part_time, contract, temporary, internship) — default full_time
- `salary_min` (integer, nullable)
- `salary_max` (integer, nullable)
- `currency` (text, default 'USD')
- `location` (text, nullable)
- `latitude` (double precision, nullable)
- `longitude` (double precision, nullable)
- `is_remote` (boolean, default false)
- `status` (enum: draft, open, closed, filled) — default open
- `view_count` (integer, default 0)
- `application_count` (integer, default 0)
- `created_at` / `updated_at` (timestamptz)

### job_applications
- `id` (uuid, PK)
- `job_id` (uuid, FK → jobs, NOT NULL)
- `applicant_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `cover_letter` (text, nullable)
- `resume_url` (text, nullable)
- `status` (enum: submitted, reviewed, shortlisted, interview, offered, rejected, withdrawn) — default submitted
- `match_score` (numeric(5,2), nullable) — 0-100 score from matching engine
- `created_at` / `updated_at` (timestamptz)

## Security
- jobs: all authenticated users can read (job board); only the company owner
  can create/update/delete jobs they own.
- job_applications: applicants can read/insert their own; company owners can
  read applications for their jobs and update application status.

## Notes
1. CASCADE deletes: deleting a company deletes its jobs; deleting a job deletes its applications.
2. `application_count` on jobs is maintained via triggers for accuracy.
3. Indexes on common query columns (status, job_type, location, applicant_id).
*/

DO $$ BEGIN
  CREATE TYPE job_type AS ENUM ('full_time', 'part_time', 'contract', 'temporary', 'internship');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE job_status AS ENUM ('draft', 'open', 'closed', 'filled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE application_status AS ENUM ('submitted', 'reviewed', 'shortlisted', 'interview', 'offered', 'rejected', 'withdrawn');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Jobs table
CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  requirements text[] NOT NULL DEFAULT '{}',
  skills text[] NOT NULL DEFAULT '{}',
  job_type job_type NOT NULL DEFAULT 'full_time',
  salary_min integer,
  salary_max integer,
  currency text NOT NULL DEFAULT 'USD',
  location text,
  latitude double precision,
  longitude double precision,
  is_remote boolean NOT NULL DEFAULT false,
  status job_status NOT NULL DEFAULT 'open',
  view_count integer NOT NULL DEFAULT 0,
  application_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- All authenticated can read jobs
DROP POLICY IF EXISTS "jobs_select_all" ON jobs;
CREATE POLICY "jobs_select_all" ON jobs FOR SELECT
  TO authenticated USING (true);

-- Only company owner can insert
DROP POLICY IF EXISTS "jobs_insert_own" ON jobs;
CREATE POLICY "jobs_insert_own" ON jobs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = jobs.company_id AND companies.owner_id = auth.uid())
  );

-- Only company owner can update
DROP POLICY IF EXISTS "jobs_update_own" ON jobs;
CREATE POLICY "jobs_update_own" ON jobs FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = jobs.company_id AND companies.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = jobs.company_id AND companies.owner_id = auth.uid())
  );

-- Only company owner can delete
DROP POLICY IF EXISTS "jobs_delete_own" ON jobs;
CREATE POLICY "jobs_delete_own" ON jobs FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM companies WHERE companies.id = jobs.company_id AND companies.owner_id = auth.uid())
  );

-- Job applications table
CREATE TABLE IF NOT EXISTS job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  cover_letter text,
  resume_url text,
  status application_status NOT NULL DEFAULT 'submitted',
  match_score numeric(5,2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

-- Applicants can read their own applications; company owners can read applications for their jobs
DROP POLICY IF EXISTS "applications_select_related" ON job_applications;
CREATE POLICY "applications_select_related" ON job_applications FOR SELECT
  TO authenticated USING (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM jobs
      JOIN companies ON companies.id = jobs.company_id
      WHERE jobs.id = job_applications.job_id AND companies.owner_id = auth.uid()
    )
  );

-- Applicants can insert their own application
DROP POLICY IF EXISTS "applications_insert_own" ON job_applications;
CREATE POLICY "applications_insert_own" ON job_applications FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = applicant_id);

-- Applicants can update (withdraw) their own; company owners can update status
DROP POLICY IF EXISTS "applications_update_related" ON job_applications;
CREATE POLICY "applications_update_related" ON job_applications FOR UPDATE
  TO authenticated USING (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM jobs
      JOIN companies ON companies.id = jobs.company_id
      WHERE jobs.id = job_applications.job_id AND companies.owner_id = auth.uid()
    )
  ) WITH CHECK (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM jobs
      JOIN companies ON companies.id = jobs.company_id
      WHERE jobs.id = job_applications.job_id AND companies.owner_id = auth.uid()
    )
  );

-- Triggers
DROP TRIGGER IF EXISTS jobs_updated_at ON jobs;
CREATE TRIGGER jobs_updated_at BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS job_applications_updated_at ON job_applications;
CREATE TRIGGER job_applications_updated_at BEFORE UPDATE ON job_applications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_job_type ON jobs(job_type);
CREATE INDEX IF NOT EXISTS idx_job_applications_applicant_id ON job_applications(applicant_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON job_applications(job_id);
