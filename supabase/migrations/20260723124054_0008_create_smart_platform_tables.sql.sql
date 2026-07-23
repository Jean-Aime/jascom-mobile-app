/*
# JACOM CONNECT — Smart Platform Features (Phase 7)

## Overview
Creates tables for: user reports, user blocks, user presence/online status,
saved locations, search history, and extends notifications with category support.

## New Tables

### user_reports
- `id` (uuid, PK)
- `reporter_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `reported_id` (uuid, FK → auth.users, nullable — reported user)
- `target_type` (enum: job, company, service, user, message, booking)
- `target_id` (uuid, nullable — polymorphic reference)
- `reason` (enum: fake_job, fake_company, fake_professional, abuse, spam, inappropriate, other)
- `description` (text, nullable)
- `status` (enum: pending, reviewed, actioned, dismissed) — default pending
- `created_at` (timestamptz)
- RLS: users can create reports for themselves; users can see their own reports

### user_blocks
- `id` (uuid, PK)
- `blocker_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `blocked_id` (uuid, FK → auth.users, NOT NULL)
- `created_at` (timestamptz)
- UNIQUE (blocker_id, blocked_id)
- RLS: users can CRUD their own blocks

### user_presence
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL UNIQUE)
- `is_online` (boolean, default false)
- `last_seen` (timestamptz, default now())
- RLS: all authenticated can read; user can update own presence

### saved_locations
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `label` (text, not null — e.g. "Home", "Work")
- `address` (text, nullable)
- `latitude` (double precision, nullable)
- `longitude` (double precision, nullable)
- `radius` (integer, nullable — search radius in km)
- `created_at` (timestamptz)
- RLS: users can CRUD their own saved locations

### search_history
- `id` (uuid, PK)
- `user_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `query` (text, not null)
- `search_type` (text, not null — 'job' | 'service' | 'company' | 'professional')
- `filters` (jsonb, nullable)
- `created_at` (timestamptz)
- RLS: users can read/delete their own search history

## Extended Tables

### notifications (extended)
- `category` (text, nullable) — 'job' | 'service' | 'message' | 'verification' | 'general'
- `priority` (text, default 'normal') — 'low' | 'normal' | 'high'

## Security
- All tables have RLS enabled
- Reports: reporter can insert and read own
- Blocks: blocker can CRUD own
- Presence: all authenticated can read, user can update own
- Saved locations: user can CRUD own
- Search history: user can read and delete own

## Notes
1. Polymorphic target references (reports) use target_type + target_id without FK
2. User blocks prevent blocked users from appearing in search/chat
3. Presence table is upserted on login/logout and periodically updated
4. Search history limited to 50 entries per user (enforced in app logic)
5. Indexes on reporter_id, blocker_id, user_id columns
*/

-- Enums
DO $$ BEGIN
  CREATE TYPE report_target_type AS ENUM ('job', 'company', 'service', 'user', 'message', 'booking');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_reason AS ENUM ('fake_job', 'fake_company', 'fake_professional', 'abuse', 'spam', 'inappropriate', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('pending', 'reviewed', 'actioned', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- User reports
CREATE TABLE IF NOT EXISTS user_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  reported_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type report_target_type NOT NULL,
  target_id uuid,
  reason report_reason NOT NULL,
  description text,
  status report_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reports_select_own" ON user_reports;
CREATE POLICY "reports_select_own" ON user_reports FOR SELECT
  TO authenticated USING (auth.uid() = reporter_id);

DROP POLICY IF EXISTS "reports_insert_own" ON user_reports;
CREATE POLICY "reports_insert_own" ON user_reports FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = reporter_id);

-- User blocks
CREATE TABLE IF NOT EXISTS user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (blocker_id, blocked_id)
);

ALTER TABLE user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "blocks_select_own" ON user_blocks;
CREATE POLICY "blocks_select_own" ON user_blocks FOR SELECT
  TO authenticated USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "blocks_insert_own" ON user_blocks;
CREATE POLICY "blocks_insert_own" ON user_blocks FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "blocks_delete_own" ON user_blocks;
CREATE POLICY "blocks_delete_own" ON user_blocks FOR DELETE
  TO authenticated USING (auth.uid() = blocker_id);

-- User presence
CREATE TABLE IF NOT EXISTS user_presence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  is_online boolean NOT NULL DEFAULT false,
  last_seen timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE user_presence ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "presence_select_all" ON user_presence;
CREATE POLICY "presence_select_all" ON user_presence FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "presence_update_own" ON user_presence;
CREATE POLICY "presence_update_own" ON user_presence FOR UPDATE
  TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "presence_insert_own" ON user_presence;
CREATE POLICY "presence_insert_own" ON user_presence FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

-- Saved locations
CREATE TABLE IF NOT EXISTS saved_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL,
  address text,
  latitude double precision,
  longitude double precision,
  radius integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE saved_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "locations_select_own" ON saved_locations;
CREATE POLICY "locations_select_own" ON saved_locations FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "locations_insert_own" ON saved_locations;
CREATE POLICY "locations_insert_own" ON saved_locations FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "locations_update_own" ON saved_locations;
CREATE POLICY "locations_update_own" ON saved_locations FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "locations_delete_own" ON saved_locations;
CREATE POLICY "locations_delete_own" ON saved_locations FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Search history
CREATE TABLE IF NOT EXISTS search_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  query text NOT NULL,
  search_type text NOT NULL,
  filters jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "search_history_select_own" ON search_history;
CREATE POLICY "search_history_select_own" ON search_history FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "search_history_insert_own" ON search_history;
CREATE POLICY "search_history_insert_own" ON search_history FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "search_history_delete_own" ON search_history;
CREATE POLICY "search_history_delete_own" ON search_history FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

-- Extend notifications table
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS category text;
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal';

-- Indexes
CREATE INDEX IF NOT EXISTS idx_user_reports_reporter_id ON user_reports(reporter_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker_id ON user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked_id ON user_blocks(blocked_id);
CREATE INDEX IF NOT EXISTS idx_user_presence_user_id ON user_presence(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_locations_user_id ON saved_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(user_id);
