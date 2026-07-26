/*
# JACOM CONNECT — Storage Buckets & Production RLS (Migration 0013)

## Changes

### 1. Storage buckets
   - avatars   : public  — profile photos visible to everyone
   - documents : private — CVs, private docs (signed URLs only)
   - certificates : private — certificate files
   - portfolio : public  — portfolio images/files

### 2. Storage RLS policies
   - avatars: anyone can read; only owner can upload/delete their own folder
   - documents: only owner can read/write their own folder
   - certificates: only owner can read/write their own folder
   - portfolio: anyone can read; only owner can upload/delete their own folder

### 3. job_applications INSERT RLS policy
   Ensure applicants can insert their own applications (gate enforced by trigger).

### 4. job_applications SELECT policy
   Applicants see their own; employers see applications for their jobs.

### 5. Privilege escalation prevention trigger on profiles
*/

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. Storage buckets
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars',      'avatars',      true,  5242880,  ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('documents',    'documents',    false, 10485760, ARRAY['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']),
  ('certificates', 'certificates', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png']),
  ('portfolio',    'portfolio',    true,  20971520, ARRAY['image/jpeg','image/png','image/webp','video/mp4','application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. Storage RLS — avatars (public bucket)
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "avatars_public_read"   ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_insert"  ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_update"  ON storage.objects;
DROP POLICY IF EXISTS "avatars_owner_delete"  ON storage.objects;

CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'avatars');

CREATE POLICY "avatars_owner_insert" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_update" ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "avatars_owner_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. Storage RLS — documents (private bucket — CVs)
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "documents_owner_select"  ON storage.objects;
DROP POLICY IF EXISTS "documents_owner_insert"  ON storage.objects;
DROP POLICY IF EXISTS "documents_owner_update"  ON storage.objects;
DROP POLICY IF EXISTS "documents_owner_delete"  ON storage.objects;
DROP POLICY IF EXISTS "documents_employer_read" ON storage.objects;

-- Owner can always read their own documents
CREATE POLICY "documents_owner_select" ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Employers can read applicant CVs when a valid application exists
CREATE POLICY "documents_employer_read" ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND EXISTS (
      SELECT 1
      FROM job_applications ja
      JOIN jobs j ON j.id = ja.job_id
      JOIN companies c ON c.id = j.company_id
      WHERE c.owner_id = auth.uid()
        AND (storage.foldername(name))[1] = ja.applicant_id::text
    )
  );

CREATE POLICY "documents_owner_insert" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "documents_owner_update" ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "documents_owner_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. Storage RLS — certificates (private bucket)
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "certificates_owner_select" ON storage.objects;
DROP POLICY IF EXISTS "certificates_owner_insert" ON storage.objects;
DROP POLICY IF EXISTS "certificates_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "certificates_owner_delete" ON storage.objects;

CREATE POLICY "certificates_owner_select" ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'certificates'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "certificates_owner_insert" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'certificates'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "certificates_owner_update" ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'certificates'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "certificates_owner_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'certificates'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. Storage RLS — portfolio (public bucket)
-- ─────────────────────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "portfolio_public_read"  ON storage.objects;
DROP POLICY IF EXISTS "portfolio_owner_insert" ON storage.objects;
DROP POLICY IF EXISTS "portfolio_owner_update" ON storage.objects;
DROP POLICY IF EXISTS "portfolio_owner_delete" ON storage.objects;

CREATE POLICY "portfolio_public_read" ON storage.objects FOR SELECT
  USING (bucket_id = 'portfolio');

CREATE POLICY "portfolio_owner_insert" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'portfolio'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "portfolio_owner_update" ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'portfolio'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "portfolio_owner_delete" ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'portfolio'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. job_applications RLS
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE job_applications ENABLE ROW LEVEL SECURITY;

-- Applicants can insert their own applications (trigger enforces gate)
DROP POLICY IF EXISTS "applications_insert_own" ON job_applications;
CREATE POLICY "applications_insert_own" ON job_applications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = applicant_id);

-- Applicants see their own; employers see applications for their jobs
DROP POLICY IF EXISTS "applications_select_own" ON job_applications;
CREATE POLICY "applications_select_own" ON job_applications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.id = job_applications.job_id
        AND c.owner_id = auth.uid()
    )
  );

-- Applicants can update (withdraw only — enforced by trigger); employers can update status
DROP POLICY IF EXISTS "applications_update_own" ON job_applications;
CREATE POLICY "applications_update_own" ON job_applications FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = applicant_id
    OR EXISTS (
      SELECT 1 FROM jobs j
      JOIN companies c ON c.id = j.company_id
      WHERE j.id = job_applications.job_id
        AND c.owner_id = auth.uid()
    )
  );

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. bookmarks RLS
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE bookmarks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bookmarks_select_own" ON bookmarks;
CREATE POLICY "bookmarks_select_own" ON bookmarks FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_insert_own" ON bookmarks;
CREATE POLICY "bookmarks_insert_own" ON bookmarks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "bookmarks_delete_own" ON bookmarks;
CREATE POLICY "bookmarks_delete_own" ON bookmarks FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. notifications RLS
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "notifications_select_own" ON notifications;
CREATE POLICY "notifications_select_own" ON notifications FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_update_own" ON notifications;
CREATE POLICY "notifications_update_own" ON notifications FOR UPDATE
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_delete_own" ON notifications;
CREATE POLICY "notifications_delete_own" ON notifications FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. job_views RLS
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE job_views ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "job_views_select_own" ON job_views;
CREATE POLICY "job_views_select_own" ON job_views FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_views_insert_own" ON job_views;
CREATE POLICY "job_views_insert_own" ON job_views FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "job_views_update_own" ON job_views;
CREATE POLICY "job_views_update_own" ON job_views FOR UPDATE
  TO authenticated USING (auth.uid() = user_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 10. Privilege escalation prevention on profiles
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION prevent_role_escalation()
RETURNS TRIGGER AS $$
BEGIN
  -- Non-admins cannot change their own role, admin_role, or suspension status
  IF auth.uid() = NEW.id THEN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Cannot change your own role.'
        USING ERRCODE = 'P0007';
    END IF;
    IF OLD.admin_role IS DISTINCT FROM NEW.admin_role THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Cannot assign admin role to yourself.'
        USING ERRCODE = 'P0008';
    END IF;
    IF OLD.is_suspended IS DISTINCT FROM NEW.is_suspended THEN
      RAISE EXCEPTION 'UNAUTHORIZED: Cannot change suspension status.'
        USING ERRCODE = 'P0009';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trg_prevent_escalation ON profiles;
CREATE TRIGGER trg_prevent_escalation
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION prevent_role_escalation();
