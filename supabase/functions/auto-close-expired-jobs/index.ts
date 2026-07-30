/**
 * JACOM CONNECT — Auto Close Expired Jobs
 *
 * Scheduled Edge Function that calls auto_close_expired_jobs() DB function.
 * Deploy and schedule via Supabase Dashboard → Edge Functions → Schedule.
 * Recommended schedule: daily at 00:05 UTC (cron: "5 0 * * *")
 *
 * Deploy: supabase functions deploy auto-close-expired-jobs
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  // Allow both scheduled invocations (POST with no body) and manual triggers
  const authHeader = req.headers.get('Authorization');

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );

  const { data, error } = await supabase.rpc('auto_close_expired_jobs');

  if (error) {
    console.error('auto_close_expired_jobs failed:', error.message);
    return new Response(JSON.stringify({ success: false, error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const closedCount = data as number;
  console.log(`auto_close_expired_jobs: closed ${closedCount} job(s)`);

  return new Response(
    JSON.stringify({ success: true, jobs_closed: closedCount }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
});
