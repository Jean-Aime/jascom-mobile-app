/*
# JACOM CONNECT — Core profiles and companies

## Overview
Creates the foundational tables for JACOM CONNECT: user profiles (extending
Supabase auth.users), and company profiles owned by employers. These are the
root entities that jobs, services, bookings, applications, and reviews will
reference in subsequent migrations.

## New Tables

### profiles
- `id` (uuid, PK, FK → auth.users) — one-to-one with the auth user
- `full_name` (text, not null)
- `email` (text, not null, unique) — mirrors auth.users.email for convenience
- `phone` (text, nullable)
- `avatar_url` (text, nullable)
- `role` (enum: job_seeker, employer, customer, professional, admin) — default job_seeker
- `bio` (text, nullable)
- `location` (text, nullable)
- `latitude` (double precision, nullable)
- `longitude` (double precision, nullable)
- `verification_status` (enum: unverified, pending, verified, rejected) — default unverified
- `availability` (enum: available, busy, unavailable) — default available
- `rating` (numeric, default 0)
- `review_count` (integer, default 0)
- `completed_jobs` (integer, default 0)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

### companies
- `id` (uuid, PK)
- `owner_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `name` (text, not null)
- `description` (text, nullable)
- `logo_url` (text, nullable)
- `industry` (text, nullable)
- `website` (text, nullable)
- `location` (text, nullable)
- `latitude` (double precision, nullable)
- `longitude` (double precision, nullable)
- `verification_status` (enum: unverified, pending, verified, rejected) — default unverified
- `employee_count` (integer, nullable)
- `created_at` (timestamptz, default now())
- `updated_at` (timestamptz, default now())

## Security
- RLS enabled on both tables.
- profiles: each authenticated user can read all profiles (marketplace needs visibility)
  but can only update/insert their own. INSERT is handled via trigger on auth signup.
- companies: anyone authenticated can read (for job browsing); only the owner can
  insert/update/delete their company.

## Notes
1. A trigger automatically creates a profile row when a new auth.users row is inserted.
2. The `updated_at` column auto-updates via trigger on every row update.
3. Role enum constrains user types to the five defined roles.
*/

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('job_seeker', 'employer', 'customer', 'professional', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE verification_status AS ENUM ('unverified', 'pending', 'verified', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE availability_status AS ENUM ('available', 'busy', 'unavailable');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  email text NOT NULL UNIQUE,
  phone text,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'job_seeker',
  bio text,
  location text,
  latitude double precision,
  longitude double precision,
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  availability availability_status NOT NULL DEFAULT 'available',
  rating numeric(3,2) NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  completed_jobs integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read profiles (marketplace visibility)
DROP POLICY IF EXISTS "profiles_select_all" ON profiles;
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT
  TO authenticated USING (true);

-- Users can only update their own profile
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  logo_url text,
  industry text,
  website text,
  location text,
  latitude double precision,
  longitude double precision,
  verification_status verification_status NOT NULL DEFAULT 'unverified',
  employee_count integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read companies
DROP POLICY IF EXISTS "companies_select_all" ON companies;
CREATE POLICY "companies_select_all" ON companies FOR SELECT
  TO authenticated USING (true);

-- Only owner can insert
DROP POLICY IF EXISTS "companies_insert_own" ON companies;
CREATE POLICY "companies_insert_own" ON companies FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = owner_id);

-- Only owner can update
DROP POLICY IF EXISTS "companies_update_own" ON companies;
CREATE POLICY "companies_update_own" ON companies FOR UPDATE
  TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- Only owner can delete
DROP POLICY IF EXISTS "companies_delete_own" ON companies;
CREATE POLICY "companies_delete_own" ON companies FOR DELETE
  TO authenticated USING (auth.uid() = owner_id);

-- updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS companies_updated_at ON companies;
CREATE TRIGGER companies_updated_at BEFORE UPDATE ON companies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_companies_owner_id ON companies(owner_id);
