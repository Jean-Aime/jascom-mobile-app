/*
# JACOM CONNECT — Customer & Professional Service Provider Module

## Overview
Extends the profiles table with professional-specific fields and creates a
professional availability schedule table. Also extends the services table with
additional service detail fields.

## Modified Tables

### profiles (extended)
New columns for professional service providers:
- `cover_photo_url` (text, nullable) — already exists in some cases
- `hourly_rate` (numeric(10,2), nullable) — professional's base hourly rate
- `min_booking_fee` (numeric(10,2), nullable) — minimum booking charge
- `service_radius` (integer, nullable) — service area in km
- `emergency_available` (boolean, default false) — emergency callout availability
- `business_address` (text, nullable) — professional's business address
- `response_time` (text, nullable) — typical response time description
- `languages` (text[], default '{}') — spoken languages
- `working_hours` (jsonb, nullable) — weekly working hours schedule
- `portfolio_images` (text[], default '{}') — portfolio image URLs
- `portfolio_videos` (text[], default '{}') — portfolio video URLs

### services (extended)
New columns:
- `estimated_duration` (text, nullable) — e.g. "2 hours"
- `service_area` (text, nullable) — service coverage area description
- `gallery` (text[], default '{}') — service gallery image URLs
- `included_items` (text[], default '{}') — what's included
- `excluded_items` (text[], default '{}') — what's not included
- `requirements` (text[], default '{}') — customer requirements

## New Tables

### professional_availability
- `id` (uuid, PK)
- `professional_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `day_of_week` (smallint, NOT NULL) — 0=Sunday to 6=Saturday
- `start_time` (time, NOT NULL)
- `end_time` (time, NOT NULL)
- `is_available` (boolean, default true)
- `created_at` (timestamptz)
- UNIQUE (professional_id, day_of_week)
- RLS: professional can CRUD their own schedule

## Security
- professional_availability: only owner can CRUD
- Extended service columns inherit existing service RLS policies

## Notes
1. Uses ALTER TABLE ADD COLUMN IF NOT EXISTS for idempotent changes
2. professional_availability uses day_of_week (0-6) + time range for weekly schedule
3. Holidays/vacations handled via is_available=false on specific dates (future-ready)
4. CHECK constraint on day_of_week (0-6)
5. Index on professional_id for schedule lookups
*/

-- Extend profiles table
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS hourly_rate numeric(10,2);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS min_booking_fee numeric(10,2);
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS service_radius integer;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS emergency_available boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS business_address text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS response_time text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS languages text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS working_hours jsonb;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_images text[] NOT NULL DEFAULT '{}';
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS portfolio_videos text[] NOT NULL DEFAULT '{}';

-- Extend services table
ALTER TABLE services ADD COLUMN IF NOT EXISTS estimated_duration text;
ALTER TABLE services ADD COLUMN IF NOT EXISTS service_area text;
ALTER TABLE services ADD COLUMN IF NOT EXISTS gallery text[] NOT NULL DEFAULT '{}';
ALTER TABLE services ADD COLUMN IF NOT EXISTS included_items text[] NOT NULL DEFAULT '{}';
ALTER TABLE services ADD COLUMN IF NOT EXISTS excluded_items text[] NOT NULL DEFAULT '{}';
ALTER TABLE services ADD COLUMN IF NOT EXISTS requirements text[] NOT NULL DEFAULT '{}';

-- Professional availability schedule
CREATE TABLE IF NOT EXISTS professional_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  day_of_week smallint NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (professional_id, day_of_week)
);

ALTER TABLE professional_availability ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "availability_select_own" ON professional_availability;
CREATE POLICY "availability_select_own" ON professional_availability FOR SELECT
  TO authenticated USING (auth.uid() = professional_id);

DROP POLICY IF EXISTS "availability_insert_own" ON professional_availability;
CREATE POLICY "availability_insert_own" ON professional_availability FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = professional_id);

DROP POLICY IF EXISTS "availability_update_own" ON professional_availability;
CREATE POLICY "availability_update_own" ON professional_availability FOR UPDATE
  TO authenticated USING (auth.uid() = professional_id) WITH CHECK (auth.uid() = professional_id);

DROP POLICY IF EXISTS "availability_delete_own" ON professional_availability;
CREATE POLICY "availability_delete_own" ON professional_availability FOR DELETE
  TO authenticated USING (auth.uid() = professional_id);

-- Index
CREATE INDEX IF NOT EXISTS idx_professional_availability_professional_id ON professional_availability(professional_id);

-- Update mock data: add new fields to existing mock profiles that are professionals
-- (This is handled in the TypeScript mock data file)
