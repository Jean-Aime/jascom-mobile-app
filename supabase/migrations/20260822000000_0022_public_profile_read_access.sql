/*
  Migration 0022 — Public Profile Read Access
  
  Allow all roles to read profile-related data for public profile pages.
  Uses TO PUBLIC to cover both authenticated and anon roles.
  Includes NOTIFY to force PostgREST schema reload.
*/

-- Profiles
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles
  FOR SELECT TO public USING (true);

-- Education
DROP POLICY IF EXISTS "education_select_public" ON education;
CREATE POLICY "education_select_public" ON education
  FOR SELECT TO public USING (true);

-- Skills
DROP POLICY IF EXISTS "skills_select_public" ON user_skills;
CREATE POLICY "skills_select_public" ON user_skills
  FOR SELECT TO public USING (true);

-- Work Experience
DROP POLICY IF EXISTS "experience_select_public" ON work_experience;
CREATE POLICY "experience_select_public" ON work_experience
  FOR SELECT TO public USING (true);

-- Certificates
DROP POLICY IF EXISTS "certificates_select_public" ON certificates;
CREATE POLICY "certificates_select_public" ON certificates
  FOR SELECT TO public USING (true);

-- Job Preferences
DROP POLICY IF EXISTS "job_prefs_select_public" ON job_preferences;
CREATE POLICY "job_prefs_select_public" ON job_preferences
  FOR SELECT TO public USING (true);

-- References
DROP POLICY IF EXISTS "references_select_public" ON job_seeker_references;
CREATE POLICY "references_select_public" ON job_seeker_references
  FOR SELECT TO public USING (true);

-- Force PostgREST to reload schema cache
SELECT pg_notify('pgrst', 'reload schema');
