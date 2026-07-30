/*
# JACOM CONNECT — application_count trigger (Migration 0018)

Keeps jobs.application_count accurate automatically.
- INSERT on job_applications → increment
- DELETE on job_applications → decrement (floor at 0)

Uses a single trigger function for both operations.
*/

CREATE OR REPLACE FUNCTION sync_application_count()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE jobs SET application_count = application_count + 1
    WHERE id = NEW.job_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE jobs SET application_count = GREATEST(application_count - 1, 0)
    WHERE id = OLD.job_id;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_application_count ON job_applications;
CREATE TRIGGER trg_application_count
  AFTER INSERT OR DELETE ON job_applications
  FOR EACH ROW EXECUTE FUNCTION sync_application_count();
