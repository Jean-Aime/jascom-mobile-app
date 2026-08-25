/*
  Run this SQL in Supabase SQL Editor to fix profile data visibility.
  This ensures all roles can read profile-related data AND forces PostgREST
  to reload its schema cache.
*/

-- 1. Drop ALL existing SELECT policies on each table (clean slate)
-- Education
DROP POLICY IF EXISTS "education_select_own" ON education;
DROP POLICY IF EXISTS "education_select_employer" ON education;
DROP POLICY IF EXISTS "education_select_public" ON education;

-- Skills
DROP POLICY IF EXISTS "skills_select_own" ON user_skills;
DROP POLICY IF EXISTS "skills_select_employer" ON user_skills;
DROP POLICY IF EXISTS "skills_select_public" ON user_skills;

-- Work Experience
DROP POLICY IF EXISTS "experience_select_own" ON work_experience;
DROP POLICY IF EXISTS "experience_select_employer" ON work_experience;
DROP POLICY IF EXISTS "experience_select_public" ON work_experience;

-- Certificates
DROP POLICY IF EXISTS "certificates_select_own" ON certificates;
DROP POLICY IF EXISTS "certificates_select_employer" ON certificates;
DROP POLICY IF EXISTS "certificates_select_public" ON certificates;

-- Profiles
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;

-- Job Preferences
DROP POLICY IF EXISTS "job_prefs_select_own" ON job_preferences;
DROP POLICY IF EXISTS "job_prefs_select_public" ON job_preferences;

-- References
DROP POLICY IF EXISTS "references_select_own" ON job_seeker_references;
DROP POLICY IF EXISTS "references_select_public" ON job_seeker_references;

-- 2. Create single permissive public SELECT policy for each table
CREATE POLICY "education_select_public" ON education
  FOR SELECT TO public USING (true);

CREATE POLICY "skills_select_public" ON user_skills
  FOR SELECT TO public USING (true);

CREATE POLICY "experience_select_public" ON work_experience
  FOR SELECT TO public USING (true);

CREATE POLICY "certificates_select_public" ON certificates
  FOR SELECT TO public USING (true);

CREATE POLICY "profiles_select_all" ON profiles
  FOR SELECT TO public USING (true);

CREATE POLICY "job_prefs_select_public" ON job_preferences
  FOR SELECT TO public USING (true);

CREATE POLICY "references_select_public" ON job_seeker_references
  FOR SELECT TO public USING (true);

-- 3. Force PostgREST to reload schema cache (CRITICAL!)
SELECT pg_notify('pgrst', 'reload schema');
