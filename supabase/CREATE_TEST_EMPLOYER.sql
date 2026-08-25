/*
  TEST EMPLOYER ACCOUNT
  =====================
  Run this in Supabase SQL Editor to create a ready-to-login employer account.
  
  Credentials:
    Email:    employer@jascom.rw
    Password: Employer123!
*/

-- 1. Create auth user
INSERT INTO auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, confirmation_token, email_change_token_new,
  recovery_token, raw_app_meta_data, raw_user_meta_data, is_super_admin
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  gen_random_uuid(),
  'authenticated',
  'authenticated',
  'employer@jascom.rw',
  crypt('Employer123!', gen_salt('bf')),
  now(),
  now(),
  now(),
  '',
  '',
  '',
  '{"provider": "email", "providers": ["email"]}',
  '{"full_name": "Test Employer", "first_name": "Test", "last_name": "Employer", "role": "employer"}',
  false
)
ON CONFLICT (email) DO NOTHING
RETURNING id;

-- 2. Get the user ID and create profile + company
DO $$
DECLARE
  v_user_id uuid;
  v_company_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = 'employer@jascom.rw';
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found - insert may have failed';
  END IF;

  -- Create profile
  INSERT INTO profiles (
    id, email, full_name, first_name, last_name, role,
    email_verified, phone_verified, verification_status,
    profile_completion, profile_strength,
    created_at, updated_at
  ) VALUES (
    v_user_id,
    'employer@jascom.rw',
    'Test Employer',
    'Test',
    'Employer',
    'employer',
    true,
    true,
    'unverified',
    40,
    35,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    role = 'employer',
    full_name = 'Test Employer',
    first_name = 'Test',
    last_name = 'Employer',
    email_verified = true,
    phone_verified = true,
    profile_completion = 40;

  -- Create company
  INSERT INTO companies (
    id, owner_id, name, industry, description,
    employee_count, country, province, district,
    verification_status, profile_completion,
    created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    'JasCom Technologies',
    'Technology',
    'A leading technology company specializing in web development, mobile apps, and digital solutions. We build innovative products that transform businesses.',
    50,
    'Rwanda',
    'Kigali',
    'Kicukiro',
    'unverified',
    65,
    now(),
    now()
  )
  ON CONFLICT DO NOTHING;
  
  RAISE NOTICE 'Employer account created successfully!';
  RAISE NOTICE 'Email: employer@jascom.rw';
  RAISE NOTICE 'Password: Employer123!';
END $$;
