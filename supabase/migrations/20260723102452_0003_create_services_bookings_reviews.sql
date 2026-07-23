/*
# JACOM CONNECT — Services, bookings, and reviews

## Overview
Creates the services marketplace tables: professional service listings, customer
bookings, and a unified reviews table that can rate jobs, services, companies,
or users.

## New Tables

### services
- `id` (uuid, PK)
- `provider_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `title` (text, not null)
- `description` (text, not null)
- `category` (enum: plumbing, electrical, cleaning, tutoring, mechanic, legal, tech, construction, beauty, other)
- `price` (numeric(10,2), not null)
- `currency` (text, default 'USD')
- `price_unit` (enum: hour, day, fixed, project) — default hour
- `location` (text, nullable)
- `latitude` / `longitude` (double precision, nullable)
- `is_available` (boolean, default true)
- `rating` (numeric(3,2), default 0)
- `review_count` (integer, default 0)
- `booking_count` (integer, default 0)
- `created_at` / `updated_at` (timestamptz)

### bookings
- `id` (uuid, PK)
- `service_id` (uuid, FK → services, NOT NULL)
- `customer_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `provider_id` (uuid, FK → auth.users, NOT NULL)
- `scheduled_at` (timestamptz, nullable)
- `location` (text, nullable)
- `notes` (text, nullable)
- `status` (enum: pending, accepted, in_progress, completed, cancelled, declined) — default pending
- `total_price` (numeric(10,2), nullable)
- `currency` (text, default 'USD')
- `created_at` / `updated_at` (timestamptz)

### reviews
- `id` (uuid, PK)
- `author_id` (uuid, FK → auth.users, NOT NULL DEFAULT auth.uid())
- `target_type` (enum: job, service, company, user)
- `target_id` (uuid, NOT NULL) — polymorphic reference
- `rating` (integer, NOT NULL, CHECK 1-5)
- `comment` (text, nullable)
- `created_at` / `updated_at` (timestamptz)

## Security
- services: all authenticated can read; only provider can insert/update/delete their own.
- bookings: customer and provider can read their own bookings; customer can insert;
  both can update status (accept/decline/complete/cancel).
- reviews: all authenticated can read; author can insert/update/delete their own review.

## Notes
1. CASCADE deletes: deleting a service deletes its bookings.
2. Polymorphic reviews use target_type + target_id (no FK constraint by design).
3. Rating CHECK constraint enforces 1-5 star range.
4. Indexes on category, provider, and booking participant columns.
*/

DO $$ BEGIN
  CREATE TYPE service_category AS ENUM ('plumbing', 'electrical', 'cleaning', 'tutoring', 'mechanic', 'legal', 'tech', 'construction', 'beauty', 'other');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE price_unit AS ENUM ('hour', 'day', 'fixed', 'project');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE booking_status AS ENUM ('pending', 'accepted', 'in_progress', 'completed', 'cancelled', 'declined');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE review_target_type AS ENUM ('job', 'service', 'company', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Services table
CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category service_category NOT NULL DEFAULT 'other',
  price numeric(10,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  price_unit price_unit NOT NULL DEFAULT 'hour',
  location text,
  latitude double precision,
  longitude double precision,
  is_available boolean NOT NULL DEFAULT true,
  rating numeric(3,2) NOT NULL DEFAULT 0,
  review_count integer NOT NULL DEFAULT 0,
  booking_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "services_select_all" ON services;
CREATE POLICY "services_select_all" ON services FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "services_insert_own" ON services;
CREATE POLICY "services_insert_own" ON services FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = provider_id);

DROP POLICY IF EXISTS "services_update_own" ON services;
CREATE POLICY "services_update_own" ON services FOR UPDATE
  TO authenticated USING (auth.uid() = provider_id) WITH CHECK (auth.uid() = provider_id);

DROP POLICY IF EXISTS "services_delete_own" ON services;
CREATE POLICY "services_delete_own" ON services FOR DELETE
  TO authenticated USING (auth.uid() = provider_id);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  provider_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_at timestamptz,
  location text,
  notes text,
  status booking_status NOT NULL DEFAULT 'pending',
  total_price numeric(10,2),
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "bookings_select_participants" ON bookings;
CREATE POLICY "bookings_select_participants" ON bookings FOR SELECT
  TO authenticated USING (auth.uid() = customer_id OR auth.uid() = provider_id);

DROP POLICY IF EXISTS "bookings_insert_customer" ON bookings;
CREATE POLICY "bookings_insert_customer" ON bookings FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = customer_id);

DROP POLICY IF EXISTS "bookings_update_participants" ON bookings;
CREATE POLICY "bookings_update_participants" ON bookings FOR UPDATE
  TO authenticated USING (auth.uid() = customer_id OR auth.uid() = provider_id)
  WITH CHECK (auth.uid() = customer_id OR auth.uid() = provider_id);

-- Reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type review_target_type NOT NULL,
  target_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "reviews_select_all" ON reviews;
CREATE POLICY "reviews_select_all" ON reviews FOR SELECT
  TO authenticated USING (true);

DROP POLICY IF EXISTS "reviews_insert_own" ON reviews;
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "reviews_update_own" ON reviews;
CREATE POLICY "reviews_update_own" ON reviews FOR UPDATE
  TO authenticated USING (auth.uid() = author_id) WITH CHECK (auth.uid() = author_id);

DROP POLICY IF EXISTS "reviews_delete_own" ON reviews;
CREATE POLICY "reviews_delete_own" ON reviews FOR DELETE
  TO authenticated USING (auth.uid() = author_id);

-- Triggers
DROP TRIGGER IF EXISTS services_updated_at ON services;
CREATE TRIGGER services_updated_at BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS bookings_updated_at ON bookings;
CREATE TRIGGER bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS reviews_updated_at ON reviews;
CREATE TRIGGER reviews_updated_at BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Indexes
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_provider_id ON services(provider_id);
CREATE INDEX IF NOT EXISTS idx_services_available ON services(is_available);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_provider_id ON bookings(provider_id);
CREATE INDEX IF NOT EXISTS idx_reviews_target ON reviews(target_type, target_id);
