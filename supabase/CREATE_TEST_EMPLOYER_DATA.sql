/*
  TEST EMPLOYER DATA — Jobs + Applications
  =========================================
  Run AFTER CREATE_TEST_EMPLOYER.sql
  Creates sample jobs and fake applications so the employer dashboard has data.
*/

DO $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
  v_job1_id uuid;
  v_job2_id uuid;
  v_job3_id uuid;
  v_job4_id uuid;
  v_job5_id uuid;
  v_applicant1 uuid;
  v_applicant2 uuid;
  v_applicant3 uuid;
  v_applicant4 uuid;
BEGIN
  -- Get user and company
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'employer@jascom.rw';
  SELECT id INTO v_company_id FROM companies WHERE owner_id = v_user_id LIMIT 1;
  
  IF v_user_id IS NULL OR v_company_id IS NULL THEN
    RAISE EXCEPTION 'Run CREATE_TEST_EMPLOYER.sql first!';
  END IF;

  -- Find existing job_seeker users to use as applicants
  SELECT id INTO v_applicant1 FROM profiles WHERE role = 'job_seeker' LIMIT 1;
  SELECT id INTO v_applicant2 FROM profiles WHERE role = 'job_seeker' OFFSET 1 LIMIT 1;
  -- For extra applicants, use the same ones or create placeholders
  v_applicant3 := v_applicant1;
  v_applicant4 := v_applicant2;

  -- ── Create 5 Jobs ──

  -- Job 1: Open
  INSERT INTO jobs (id, company_id, title, description, job_type, department, experience_level, work_mode, salary_min, salary_max, location, status, skills, requirements, responsibilities, num_positions, deadline, view_count, application_count, created_at)
  VALUES (
    gen_random_uuid(), v_company_id,
    'Senior React Native Developer',
    'We are looking for an experienced React Native developer to join our mobile team. You will build cross-platform mobile applications using React Native and Expo. Must have 3+ years of experience with mobile development.',
    'full_time', 'Engineering', 'senior', 'hybrid',
    800000, 1500000,
    'Kigali, Rwanda', 'open',
    ARRAY['React Native', 'TypeScript', 'Expo', 'JavaScript', 'Mobile Development'],
    ARRAY['3+ years mobile dev experience', 'Published apps on App Store/Play Store', 'Strong TypeScript skills', 'Git proficiency'],
    ARRAY['Build and maintain mobile apps', 'Code review and mentoring', 'Collaborate with design team', 'Optimize app performance'],
    2, (now() + interval '30 days')::date, 47, 8, now() - interval '5 days'
  ) RETURNING id INTO v_job1_id;

  -- Job 2: Open
  INSERT INTO jobs (id, company_id, title, description, job_type, department, experience_level, work_mode, salary_min, salary_max, location, status, skills, requirements, responsibilities, num_positions, deadline, view_count, application_count, created_at)
  VALUES (
    gen_random_uuid(), v_company_id,
    'Full Stack Developer (Node.js + React)',
    'Join our web development team to build modern web applications. You will work with Node.js backend and React frontend, building scalable APIs and beautiful user interfaces.',
    'full_time', 'Engineering', 'mid', 'remote',
    600000, 1200000,
    'Remote (Rwanda)', 'open',
    ARRAY['Node.js', 'React', 'PostgreSQL', 'REST API', 'TypeScript'],
    ARRAY['2+ years full stack experience', 'Node.js and React proficiency', 'Database design knowledge'],
    ARRAY['Design and build APIs', 'Develop React components', 'Write unit tests', 'Deploy to production'],
    3, (now() + interval '45 days')::date, 82, 15, now() - interval '3 days'
  ) RETURNING id INTO v_job2_id;

  -- Job 3: Open
  INSERT INTO jobs (id, company_id, title, description, job_type, department, experience_level, work_mode, salary_min, salary_max, location, status, skills, requirements, responsibilities, num_positions, deadline, view_count, application_count, created_at)
  VALUES (
    gen_random_uuid(), v_company_id,
    'UI/UX Designer',
    'We need a creative UI/UX designer to craft intuitive and beautiful interfaces for our web and mobile products. You will work closely with developers and product managers.',
    'full_time', 'Design', 'mid', 'onsite',
    500000, 1000000,
    'Kigali, Rwanda', 'open',
    ARRAY['Figma', 'UI Design', 'UX Research', 'Prototyping', 'Design Systems'],
    ARRAY['2+ years UI/UX experience', 'Strong Figma skills', 'Portfolio required'],
    ARRAY['Design user interfaces', 'Conduct user research', 'Create prototypes', 'Maintain design system'],
    1, (now() + interval '21 days')::date, 34, 5, now() - interval '7 days'
  ) RETURNING id INTO v_job3_id;

  -- Job 4: Draft
  INSERT INTO jobs (id, company_id, title, description, job_type, department, experience_level, work_mode, location, status, skills, num_positions, view_count, application_count, created_at)
  VALUES (
    gen_random_uuid(), v_company_id,
    'DevOps Engineer',
    'We are looking for a DevOps engineer to manage our cloud infrastructure and CI/CD pipelines.',
    'full_time', 'Operations', 'senior', 'hybrid',
    'Kigali, Rwanda', 'draft',
    ARRAY['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Terraform'],
    1, 0, 0, now() - interval '1 day'
  ) RETURNING id INTO v_job4_id;

  -- Job 5: Closed
  INSERT INTO jobs (id, company_id, title, description, job_type, department, experience_level, work_mode, salary_min, salary_max, location, status, skills, num_positions, deadline, view_count, application_count, created_at)
  VALUES (
    gen_random_uuid(), v_company_id,
    'Junior Frontend Developer',
    'Entry-level frontend developer position for recent graduates.',
    'full_time', 'Engineering', 'entry', 'onsite',
    300000, 500000,
    'Kigali, Rwanda', 'closed',
    ARRAY['HTML', 'CSS', 'JavaScript', 'React'],
    2, (now() - interval '10 days')::date, 156, 23, now() - interval '60 days'
  ) RETURNING id INTO v_job5_id;

  -- ── Create Applications (if applicants exist) ──

  IF v_applicant1 IS NOT NULL THEN
    INSERT INTO job_applications (job_id, applicant_id, status, cover_letter, created_at)
    VALUES
      (v_job1_id, v_applicant1, 'shortlisted', 'I have 4 years of React Native experience and have shipped 3 production apps.', now() - interval '4 days'),
      (v_job2_id, v_applicant1, 'submitted', 'Interested in the full stack role. My portfolio includes several React + Node.js projects.', now() - interval '2 days');
  END IF;

  IF v_applicant2 IS NOT NULL THEN
    INSERT INTO job_applications (job_id, applicant_id, status, cover_letter, created_at)
    VALUES
      (v_job1_id, v_applicant2, 'interview', 'Senior mobile developer with 5+ years experience in React Native and native iOS.', now() - interval '3 days'),
      (v_job3_id, v_applicant2, 'reviewed', 'I am a UI/UX designer with a strong portfolio in mobile app design.', now() - interval '1 day');
  END IF;

  IF v_applicant3 IS NOT NULL AND v_applicant3 != v_applicant1 THEN
    INSERT INTO job_applications (job_id, applicant_id, status, cover_letter, created_at)
    VALUES
      (v_job2_id, v_applicant3, 'offered', 'Full stack developer with 3 years experience in Node.js and React.', now() - interval '5 days');
  END IF;

  IF v_applicant4 IS NOT NULL AND v_applicant4 != v_applicant2 THEN
    INSERT INTO job_applications (job_id, applicant_id, status, cover_letter, created_at)
    VALUES
      (v_job1_id, v_applicant4, 'submitted', 'Junior React Native developer eager to learn and contribute.', now() - interval '1 day'),
      (v_job2_id, v_applicant4, 'rejected', 'Looking for full stack opportunities.', now() - interval '6 days');
  END IF;

  RAISE NOTICE 'Test data created: 5 jobs, applications with various statuses';
  RAISE NOTICE 'Job 1 (Senior React Native): Open, 8 applicants';
  RAISE NOTICE 'Job 2 (Full Stack): Open, 15 applicants';
  RAISE NOTICE 'Job 3 (UI/UX Designer): Open, 5 applicants';
  RAISE NOTICE 'Job 4 (DevOps): Draft, 0 applicants';
  RAISE NOTICE 'Job 5 (Junior Frontend): Closed, 23 applicants';
END $$;
