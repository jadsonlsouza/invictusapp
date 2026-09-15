begin;

select plan(9);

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

select * from finish();
rollback;
