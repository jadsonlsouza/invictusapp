create type public.access_request_status as enum ('pending', 'approved', 'rejected');

create table public.access_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id) on delete cascade,
  full_name text not null check (length(full_name) between 2 and 200),
  email text not null unique,
  whatsapp text not null check (length(whatsapp) between 10 and 15),
  goal text not null default '',
  status public.access_request_status not null default 'pending',
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.access_requests enable row level security;

create policy access_requests_self_read on public.access_requests for select to authenticated
  using (profile_id = (select auth.uid()));
create policy access_requests_nutritionist_pending_read on public.access_requests for select to authenticated
  using (status = 'pending' and public.is_nutritionist());

revoke all on public.access_requests from public, anon, authenticated;
grant select on public.access_requests to authenticated;
grant all on public.access_requests to service_role;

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

  if new.raw_user_meta_data ->> 'signup_origin' = 'self_service'
    and coalesce(length(new.raw_user_meta_data ->> 'full_name'), 0) between 2 and 200
    and coalesce(length(regexp_replace(new.raw_user_meta_data ->> 'whatsapp', '[^0-9]', '', 'g')), 0) between 10 and 15
    and new.email is not null then
    insert into public.access_requests(profile_id, full_name, email, whatsapp, goal)
      values (
        new.id,
        new.raw_user_meta_data ->> 'full_name',
        lower(new.email),
        regexp_replace(new.raw_user_meta_data ->> 'whatsapp', '[^0-9]', '', 'g'),
        left(coalesce(new.raw_user_meta_data ->> 'goal', ''), 1000)
      );
  end if;
  return new;
end;
$$;

create or replace function public.approve_access_request(p_request_id uuid, p_nutritionist_id uuid)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_request public.access_requests%rowtype;
  v_patient_id uuid;
begin
  if not exists(select 1 from public.profiles where id = p_nutritionist_id and role = 'nutritionist') then
    raise exception 'NUTRITIONIST_REQUIRED';
  end if;

  select * into v_request from public.access_requests
    where id = p_request_id and status = 'pending' for update;
  if not found then raise exception 'REQUEST_NOT_AVAILABLE'; end if;
  if exists(select 1 from public.patients where profile_id = v_request.profile_id) then
    raise exception 'PATIENT_ALREADY_LINKED';
  end if;

  insert into public.patients(profile_id, nutritionist_id, full_name, email, whatsapp)
    values(v_request.profile_id, p_nutritionist_id, v_request.full_name, v_request.email, v_request.whatsapp)
    returning id into v_patient_id;
  insert into public.anamneses(patient_id, data)
    values(v_patient_id, jsonb_build_object('name', v_request.full_name, 'email', v_request.email, 'goal', v_request.goal));
  update public.access_requests
    set status = 'approved', reviewed_by = p_nutritionist_id, reviewed_at = now()
    where id = v_request.id;
  return v_patient_id;
end;
$$;

create or replace function public.reject_access_request(p_request_id uuid, p_nutritionist_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not exists(select 1 from public.profiles where id = p_nutritionist_id and role = 'nutritionist') then
    raise exception 'NUTRITIONIST_REQUIRED';
  end if;
  update public.access_requests
    set status = 'rejected', reviewed_by = p_nutritionist_id, reviewed_at = now()
    where id = p_request_id and status = 'pending';
  if not found then raise exception 'REQUEST_NOT_AVAILABLE'; end if;
end;
$$;

revoke all on function public.approve_access_request(uuid, uuid) from public, anon, authenticated;
revoke all on function public.reject_access_request(uuid, uuid) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.approve_access_request(uuid, uuid) to service_role;
grant execute on function public.reject_access_request(uuid, uuid) to service_role;
