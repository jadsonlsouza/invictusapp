create table public.patients (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null unique references public.profiles(id),
  nutritionist_id uuid not null references public.profiles(id),
  full_name text not null check (length(full_name) between 2 and 200),
  email text not null unique,
  whatsapp text not null,
  created_at timestamptz not null default now()
);
create index patients_nutritionist_idx on public.patients(nutritionist_id);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  start_date date not null,
  duration_months integer not null check (duration_months between 1 and 120),
  end_date date not null,
  previous_plan_id uuid references public.plans(id),
  billing_reference text,
  created_at timestamptz not null default now(),
  check (end_date = (start_date + make_interval(months => duration_months))::date)
);
create index plans_patient_created_idx on public.plans(patient_id, created_at desc);
create unique index plans_single_renewal_idx on public.plans(previous_plan_id) where previous_plan_id is not null;

create table public.anamneses (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null unique references public.patients(id),
  data jsonb not null default '{}' check (jsonb_typeof(data) = 'object'),
  current_step integer not null default 1 check (current_step between 1 and 10),
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

create table public.anamnese_media (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  kind text not null check (kind in ('exam', 'front', 'side', 'back')),
  path text not null unique,
  mime text not null,
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  unique(patient_id, kind),
  check (path like patient_id::text || '/anamnese/%'),
  check ((kind = 'exam' and mime = 'application/pdf') or (kind <> 'exam' and mime in ('image/jpeg', 'image/png', 'image/webp')))
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  patient_id uuid not null references public.patients(id),
  plan_id uuid references public.plans(id),
  kind text not null,
  window_date date not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique(recipient_id, plan_id, kind, window_date)
);
create index notifications_patient_idx on public.notifications(patient_id);
create table public.engagement_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  event_type text not null,
  reference_id uuid not null,
  created_at timestamptz not null default now(),
  unique(patient_id, event_type, reference_id)
);

alter table public.patients enable row level security;
alter table public.plans enable row level security;
alter table public.anamneses enable row level security;
alter table public.anamnese_media enable row level security;
alter table public.notifications enable row level security;
alter table public.engagement_events enable row level security;

create policy patients_read on public.patients for select to authenticated
  using (profile_id = (select auth.uid()) or nutritionist_id = (select auth.uid()));
create policy plans_read on public.plans for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));
create policy plans_append on public.plans for insert to authenticated
  with check (public.is_nutritionist() and exists(select 1 from public.patients p where p.id = patient_id and p.nutritionist_id = (select auth.uid())));
create policy anamneses_read on public.anamneses for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));
create policy anamnese_media_read on public.anamnese_media for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));
create policy notifications_read on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));
create policy notifications_mark_read on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create policy engagement_read on public.engagement_events for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));

-- No browser write can bypass server validation or mark intake as complete.
revoke all on public.patients, public.plans, public.anamneses, public.anamnese_media, public.notifications, public.engagement_events from anon, authenticated;
grant select on public.patients, public.plans, public.anamneses, public.anamnese_media, public.notifications, public.engagement_events to authenticated;
grant insert on public.plans to authenticated;
grant update(read_at) on public.notifications to authenticated;
grant all on public.patients, public.plans, public.anamneses, public.anamnese_media, public.notifications, public.engagement_events to service_role;
revoke update on public.profiles from public, anon, authenticated;
grant update(full_name) on public.profiles to authenticated;

create function public.preserve_plan_history() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op <> 'INSERT' then raise exception 'Plan history is append-only'; end if;
  if new.previous_plan_id is not null and not exists (
    select 1 from public.plans where id = new.previous_plan_id and patient_id = new.patient_id
  ) then raise exception 'Renewal must reference the same patient'; end if;
  return new;
end;
$$;
create trigger preserve_plan_history before insert or update or delete on public.plans
  for each row execute function public.preserve_plan_history();

-- Transactional onboarding; callable only after trusted server authorization.
create function public.onboard_patient(p_profile_id uuid, p_nutritionist_id uuid, p_name text, p_email text, p_whatsapp text, p_start date, p_months integer)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_patient uuid;
begin
  if not exists(select 1 from public.profiles where id = p_nutritionist_id and role = 'nutritionist') or
     not exists(select 1 from public.profiles where id = p_profile_id and role = 'patient') then
    raise exception 'Invalid patient or nutritionist';
  end if;
  insert into public.patients(profile_id, nutritionist_id, full_name, email, whatsapp)
    values(p_profile_id, p_nutritionist_id, p_name, lower(p_email), p_whatsapp) returning id into v_patient;
  insert into public.plans(patient_id, start_date, duration_months, end_date)
    values(v_patient, p_start, p_months, (p_start + make_interval(months => p_months))::date);
  insert into public.anamneses(patient_id, data)
    values(v_patient, jsonb_build_object('name', p_name, 'email', lower(p_email)));
  return v_patient;
end;
$$;
revoke all on function public.onboard_patient(uuid, uuid, text, text, text, date, integer) from public, anon, authenticated;
grant execute on function public.onboard_patient(uuid, uuid, text, text, text, date, integer) to service_role;

create function public.complete_anamnese(p_patient_id uuid, p_data jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare v_anamnese uuid;
begin
  update public.anamneses set data = p_data, current_step = 10, completed_at = now(), updated_at = now()
    where patient_id = p_patient_id and completed_at is null returning id into v_anamnese;
  if v_anamnese is null then raise exception 'Intake missing or already complete'; end if;
  update public.profiles set anamnese_completed_at = now(), updated_at = now()
    where id = (select profile_id from public.patients where id = p_patient_id);
  insert into public.engagement_events(patient_id, event_type, reference_id)
    values(p_patient_id, 'anamnese_completed', v_anamnese) on conflict do nothing;
end;
$$;
revoke all on function public.complete_anamnese(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.complete_anamnese(uuid, jsonb) to service_role;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('clinical-media', 'clinical-media', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp']);

-- Uploads use narrowly scoped signed tokens issued by the server. No general browser INSERT/UPDATE/DELETE policy.
create policy clinical_media_read on storage.objects for select to authenticated
using (bucket_id = 'clinical-media' and exists (
  select 1 from public.patients p where p.id::text = (storage.foldername(name))[1]
));
