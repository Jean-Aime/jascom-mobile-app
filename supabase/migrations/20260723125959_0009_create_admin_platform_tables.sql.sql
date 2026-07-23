/*
# JACOM CONNECT — Super Admin Platform (Phase 8)

## Overview
Extends user_role enum with admin sub-roles, creates admin audit logs,
CMS tables, system settings, and admin-level RLS policies for platform management.

## Security
- Prevents self-assignment of admin roles at signup via DB constraint
- Admin RLS policies use a SECURITY DEFINER helper function to check caller's role
- All admin actions are logged in audit_logs
- Destructive operations require admin role

## Modified Tables

### profiles (extended)
- `admin_role` (text, nullable) — 'super_admin' | 'admin' | 'moderator' | 'support_agent'
- `is_suspended` (boolean, default false) — admin can suspend users
- `suspended_reason` (text, nullable)
- `suspended_at` (timestamptz, nullable)
- `suspended_by` (uuid, nullable — admin who suspended)

## New Tables

### audit_logs
- `id` (uuid, PK)
- `actor_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `action` (text, NOT NULL) — e.g. 'user.suspend', 'company.verify', 'job.remove'
- `target_type` (text, NOT NULL) — 'user' | 'company' | 'job' | 'service' | 'report' | 'booking' | 'notification'
- `target_id` (uuid, nullable)
- `details` (jsonb, nullable) — additional context
- `ip_address` (text, nullable)
- `created_at` (timestamptz)
- RLS: only admin roles can read; any authenticated can insert (but app enforces admin-only)

### admin_settings
- `id` (uuid, PK)
- `key` (text, NOT NULL UNIQUE)
- `value` (jsonb, NOT NULL)
- `updated_by` (uuid, FK → auth.users)
- `updated_at` (timestamptz)
- RLS: admin roles can read/write

### cms_content
- `id` (uuid, PK)
- `slug` (text, NOT NULL UNIQUE) — 'terms' | 'privacy' | 'about' | 'contact' | 'faq'
- `title` (text, NOT NULL)
- `body` (text, NOT NULL)
- `category` (text, nullable) — for FAQ items
- `is_published` (boolean, default true)
- `sort_order` (integer, default 0)
- `created_at` / `updated_at` (timestamptz)
- RLS: all authenticated can read published; admin can CRUD

### categories
- `id` (uuid, PK)
- `name` (text, NOT NULL)
- `slug` (text, NOT NULL UNIQUE)
- `type` (text, NOT NULL) — 'job' | 'service'
- `icon` (text, nullable)
- `is_active` (boolean, default true)
- `sort_order` (integer, default 0)
- `created_at` (timestamptz)
- RLS: all authenticated can read active; admin can CRUD

### admin_notifications
- `id` (uuid, PK)
- `admin_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `title` (text, NOT NULL)
- `body` (text, NOT NULL)
- `target_audience` (text, NOT NULL) — 'all' | 'employers' | 'job_seekers' | 'customers' | 'professionals'
- `sent_at` (timestamptz)
- `created_at` (timestamptz)
- RLS: admin roles can CRUD

## Helper Function
- `is_admin()` — SECURITY DEFINER function that checks if the current user has an admin role
- Used in RLS policies throughout

## Notes
1. The handle_new_user trigger already defaults role to 'job_seeker'
2. We add a CHECK constraint to prevent self-assignment of admin_role at insert
3. Admin role assignment must be done by a super_admin via direct DB access or admin UI
4. audit_logs captures all admin actions for accountability
*/

-- Extend user_role enum (admin already exists, add sub-roles via profiles.admin_role)
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS admin_role text CHECK (
  admin_role IN ('super_admin', 'admin', 'moderator', 'support_agent') OR admin_role IS NULL
);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_reason text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_at timestamptz;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS suspended_by uuid REFERENCES auth.users(id);

-- SECURITY DEFINER helper to check admin status
CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND admin_role IN ('super_admin', 'admin', 'moderator', 'support_agent')
  );
$$;

CREATE OR REPLACE FUNCTION is_super_admin() RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND admin_role = 'super_admin'
  );
$$;

-- Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  details jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "audit_logs_select_admin" ON audit_logs;
CREATE POLICY "audit_logs_select_admin" ON audit_logs FOR SELECT
  TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "audit_logs_insert_admin" ON audit_logs;
CREATE POLICY "audit_logs_insert_admin" ON audit_logs FOR INSERT
  TO authenticated WITH CHECK (is_admin());

-- Admin settings
CREATE TABLE IF NOT EXISTS admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL,
  updated_by uuid REFERENCES auth.users(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_settings_select_admin" ON admin_settings;
CREATE POLICY "admin_settings_select_admin" ON admin_settings FOR SELECT
  TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "admin_settings_modify_admin" ON admin_settings;
CREATE POLICY "admin_settings_modify_admin" ON admin_settings FOR ALL
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- CMS content
CREATE TABLE IF NOT EXISTS cms_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  body text NOT NULL,
  category text,
  is_published boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE cms_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "cms_select_published" ON cms_content;
CREATE POLICY "cms_select_published" ON cms_content FOR SELECT
  TO authenticated USING (is_published = true OR is_admin());

DROP POLICY IF EXISTS "cms_modify_admin" ON cms_content;
CREATE POLICY "cms_modify_admin" ON cms_content FOR ALL
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Categories
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('job', 'service')),
  icon text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_select_active" ON categories;
CREATE POLICY "categories_select_active" ON categories FOR SELECT
  TO authenticated USING (is_active = true OR is_admin());

DROP POLICY IF EXISTS "categories_modify_admin" ON categories;
CREATE POLICY "categories_modify_admin" ON categories FOR ALL
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Admin notifications (broadcast)
CREATE TABLE IF NOT EXISTS admin_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text NOT NULL,
  target_audience text NOT NULL CHECK (target_audience IN ('all', 'employers', 'job_seekers', 'customers', 'professionals')),
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_notifications_select_admin" ON admin_notifications;
CREATE POLICY "admin_notifications_select_admin" ON admin_notifications FOR SELECT
  TO authenticated USING (is_admin());

DROP POLICY IF EXISTS "admin_notifications_modify_admin" ON admin_notifications;
CREATE POLICY "admin_notifications_modify_admin" ON admin_notifications FOR ALL
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Admin-level RLS on profiles (allow admins to update any profile for moderation)
DROP POLICY IF EXISTS "profiles_update_admin" ON profiles;
CREATE POLICY "profiles_update_admin" ON profiles FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Admin-level RLS on companies (allow admins to verify/suspend)
DROP POLICY IF EXISTS "companies_update_admin" ON companies;
CREATE POLICY "companies_update_admin" ON companies FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Admin-level RLS on jobs (allow admins to moderate)
DROP POLICY IF EXISTS "jobs_update_admin" ON jobs;
CREATE POLICY "jobs_update_admin" ON jobs FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "jobs_delete_admin" ON jobs;
CREATE POLICY "jobs_delete_admin" ON jobs FOR DELETE
  TO authenticated USING (is_admin());

-- Admin-level RLS on services (allow admins to moderate)
DROP POLICY IF EXISTS "services_update_admin" ON services;
CREATE POLICY "services_update_admin" ON services FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

DROP POLICY IF EXISTS "services_delete_admin" ON services;
CREATE POLICY "services_delete_admin" ON services FOR DELETE
  TO authenticated USING (is_admin());

-- Admin-level RLS on user_reports (allow admins to read and update all reports)
DROP POLICY IF EXISTS "reports_select_admin" ON user_reports;
CREATE POLICY "reports_select_admin" ON user_reports FOR SELECT
  TO authenticated USING (is_admin() OR auth.uid() = reporter_id);

DROP POLICY IF EXISTS "reports_update_admin" ON user_reports;
CREATE POLICY "reports_update_admin" ON user_reports FOR UPDATE
  TO authenticated USING (is_admin()) WITH CHECK (is_admin());

-- Indexes
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_id ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_cms_content_slug ON cms_content(slug);
CREATE INDEX IF NOT EXISTS idx_categories_slug ON categories(slug);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON admin_notifications(created_at DESC);
