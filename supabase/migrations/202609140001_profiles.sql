create type public.profile_role as enum ('patient', 'nutritionist');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.profile_role not null default 'patient',
  full_name text not null default '',
  anamnese_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_nutritionist()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'nutritionist'
  );
$$;

create policy "Users can read their own profile"
on public.profiles for select
to authenticated
using (id = auth.uid());

create policy "Nutritionists can read profiles"
on public.profiles for select
to authenticated
using (public.is_nutritionist());

create policy "Users can update their own profile"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

create or replace function public.profile_role_from_app_metadata(metadata jsonb)
returns public.profile_role
language sql
immutable
set search_path = public
as $$
  select case
    when metadata ->> 'role' = 'nutritionist' then 'nutritionist'::public.profile_role
    else 'patient'::public.profile_role
  end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    public.profile_role_from_app_metadata(new.raw_app_meta_data),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
