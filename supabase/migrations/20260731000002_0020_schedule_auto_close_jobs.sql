/*
# JACOM CONNECT — Schedule auto_close_expired_jobs (Migration 0020)

Schedules auto_close_expired_jobs() to run daily at 00:05 UTC via pg_cron.

pg_cron is available on Supabase Pro and above.
On Free tier this block is skipped safely — the function still exists and
can be called manually or via an Edge Function cron trigger instead.
*/

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_extension WHERE extname = 'pg_cron'
  ) THEN
    -- Remove any existing schedule to avoid duplicates
    PERFORM cron.unschedule('auto-close-expired-jobs');

    PERFORM cron.schedule(
      'auto-close-expired-jobs',   -- job name
      '5 0 * * *',                 -- daily at 00:05 UTC
      'SELECT auto_close_expired_jobs()'
    );
  END IF;
END;
$$;
