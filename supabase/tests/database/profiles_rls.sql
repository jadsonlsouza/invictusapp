begin;

select plan(11);

select policies_are(
  'public',
  'profiles',
  array[
    'Nutritionists can read profiles',
    'Users can read their own profile',
    'Users can update their own profile'
  ],
  'profiles exposes only the expected authenticated policies'
);

select policy_cmd_is(
  'public', 'profiles', 'Nutritionists can read profiles', 'SELECT',
  'nutritionists may read profiles'
);

select policy_cmd_is(
  'public', 'profiles', 'Users can read their own profile', 'SELECT',
  'users may read only their own profile'
);

select policy_cmd_is(
  'public', 'profiles', 'Users can update their own profile', 'UPDATE',
  'users may update their own profile without creating profiles'
);

select ok(
  pg_get_functiondef('public.handle_new_user()'::regprocedure) like '%raw_app_meta_data%',
  'the auth trigger reads the service-controlled app metadata for role assignment'
);

select is(
  public.profile_role_from_app_metadata('{"role":"nutritionist"}'::jsonb),
  'nutritionist'::public.profile_role,
  'trusted app metadata can provision a nutritionist'
);

select is(
  public.profile_role_from_app_metadata('{}'::jsonb),
  'patient'::public.profile_role,
  'missing app metadata role defaults to patient'
);

select is(
  public.profile_role_from_app_metadata('{"role":"admin"}'::jsonb),
  'patient'::public.profile_role,
  'unknown app metadata role defaults to patient'
);

select ok(
  pg_get_functiondef('public.handle_new_user()'::regprocedure) not like '%raw_user_meta_data ->> ''role''%',
  'the auth trigger never promotes a user-controlled metadata role'
);

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data
)
values (
  '11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'patient-meta@example.com', 'not-used', now(),
  '{}', '{"role":"nutritionist","full_name":"Patient Meta"}'
), (
  '22222222-2222-2222-2222-222222222222', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'nutritionist-app@example.com', 'not-used', now(),
  '{"role":"nutritionist"}', '{"role":"patient","full_name":"Nutritionist App"}'
);

select is(
  (select role from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'patient'::public.profile_role,
  'the real auth trigger ignores a nutritionist value in raw_user_meta_data'
);

select is(
  (select role from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'nutritionist'::public.profile_role,
  'the real auth trigger accepts a nutritionist value in raw_app_meta_data'
);

select * from finish();
rollback;
