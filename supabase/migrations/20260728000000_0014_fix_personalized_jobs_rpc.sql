/*
# JACOM CONNECT — Fix get_personalized_jobs return type (Migration 0014)

The original function in 0012 was missing several columns from the jobs table
in its RETURNS TABLE definition. This caused the RPC to fail when the frontend
tried to join the result with the full jobs table.

Fix: redefine the function to return all jobs columns + match_score.
*/

DROP FUNCTION IF EXISTS get_personalized_jobs(uuid, integer);

CREATE OR REPLACE FUNCTION get_personalized_jobs(p_user_id uuid, p_limit integer DEFAULT 20)
RETURNS TABLE (
  id                uuid,
  company_id        uuid,
  title             text,
  description       text,
  requirements      text[],
  skills            text[],
  job_type          job_type,
  salary_min        integer,
  salary_max        integer,
  currency          text,
  location          text,
  latitude          double precision,
  longitude         double precision,
  is_remote         boolean,
  status            job_status,
  view_count        integer,
  application_count integer,
  created_at        timestamptz,
  updated_at        timestamptz,
  deadline          date,
  benefits          text[],
  department        text,
  experience_level  text,
  num_positions     integer,
  required_documents text[],
  qualifications    text[],
  responsibilities  text[],
  match_score       integer
) AS $$
DECLARE
  v_user_skills       text[];
  v_pref_job_types    text[];
  v_pref_arrangements text[];
  v_applied_job_ids   uuid[];
BEGIN
  -- Fetch user's skills as lowercase array
  SELECT array_agg(lower(name)) INTO v_user_skills
  FROM user_skills WHERE user_id = p_user_id;
  v_user_skills := COALESCE(v_user_skills, '{}');

  -- Fetch job type and work arrangement preferences
  SELECT
    COALESCE(preferred_job_types, '{}'),
    COALESCE(preferred_work_arrangements, '{}')
  INTO v_pref_job_types, v_pref_arrangements
  FROM job_preferences WHERE user_id = p_user_id;

  v_pref_job_types    := COALESCE(v_pref_job_types, '{}');
  v_pref_arrangements := COALESCE(v_pref_arrangements, '{}');

  -- Fetch already-applied job IDs to exclude
  SELECT array_agg(job_id) INTO v_applied_job_ids
  FROM job_applications WHERE applicant_id = p_user_id;
  v_applied_job_ids := COALESCE(v_applied_job_ids, '{}');

  RETURN QUERY
  SELECT
    j.id,
    j.company_id,
    j.title,
    j.description,
    j.requirements,
    j.skills,
    j.job_type,
    j.salary_min,
    j.salary_max,
    j.currency,
    j.location,
    j.latitude,
    j.longitude,
    j.is_remote,
    j.status,
    j.view_count,
    j.application_count,
    j.created_at,
    j.updated_at,
    j.deadline,
    j.benefits,
    j.department,
    j.experience_level,
    j.num_positions,
    j.required_documents,
    j.qualifications,
    j.responsibilities,
    -- Match score: skill overlap (0-60) + job type (0-20) + work arrangement (0-20)
    (
      LEAST(
        (
          SELECT COUNT(*)::integer * 10
          FROM unnest(j.skills) AS js
          WHERE lower(js) = ANY(v_user_skills)
        ),
        60
      )
      + CASE WHEN j.job_type::text = ANY(v_pref_job_types) THEN 20 ELSE 0 END
      + CASE
          WHEN j.is_remote AND 'remote' = ANY(v_pref_arrangements) THEN 20
          WHEN NOT j.is_remote AND 'onsite' = ANY(v_pref_arrangements) THEN 10
          WHEN 'hybrid' = ANY(v_pref_arrangements) THEN 10
          ELSE 0
        END
    )::integer AS match_score
  FROM jobs j
  WHERE
    j.status = 'open'
    AND (j.deadline IS NULL OR j.deadline >= CURRENT_DATE)
    AND j.id != ALL(v_applied_job_ids)
  ORDER BY match_score DESC, j.created_at DESC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
