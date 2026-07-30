/*
# JACOM CONNECT — rating + review_count triggers (Migration 0019)

Keeps rating and review_count accurate on profiles, services, and companies
whenever a review is inserted, updated, or deleted.

Handles all three target_type values:
  'user'    → profiles.rating / profiles.review_count
  'service' → services.rating / services.review_count
  'company' → companies.rating / companies.review_count

Uses AVG(rating) so the value is always exact, never drifts.
*/

-- Add rating + review_count to companies if not already present
ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS rating numeric(3,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION sync_review_stats()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_target_id uuid;
  v_target_type review_target_type;
  v_avg numeric(3,2);
  v_count integer;
BEGIN
  -- Determine which row changed
  IF TG_OP = 'DELETE' THEN
    v_target_id   := OLD.target_id;
    v_target_type := OLD.target_type;
  ELSE
    v_target_id   := NEW.target_id;
    v_target_type := NEW.target_type;
  END IF;

  SELECT COALESCE(AVG(rating), 0), COUNT(*)
    INTO v_avg, v_count
    FROM reviews
   WHERE target_type = v_target_type
     AND target_id   = v_target_id;

  IF v_target_type = 'user' THEN
    UPDATE profiles
       SET rating = v_avg, review_count = v_count
     WHERE id = v_target_id;

  ELSIF v_target_type = 'service' THEN
    UPDATE services
       SET rating = v_avg, review_count = v_count
     WHERE id = v_target_id;

  ELSIF v_target_type = 'company' THEN
    UPDATE companies
       SET rating = v_avg, review_count = v_count
     WHERE id = v_target_id;
  END IF;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_review_stats ON reviews;
CREATE TRIGGER trg_review_stats
  AFTER INSERT OR UPDATE OF rating OR DELETE ON reviews
  FOR EACH ROW EXECUTE FUNCTION sync_review_stats();
