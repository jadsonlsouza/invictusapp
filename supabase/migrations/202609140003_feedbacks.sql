create table public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  cycle_key text not null check (cycle_key ~ '^\d{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$'),
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  submitted_at timestamptz not null default now(),
  review_revision uuid not null default gen_random_uuid(),
  unique(patient_id, cycle_key),
  unique(id, review_revision),
  unique(id, patient_id, cycle_key)
);
create index feedbacks_patient_submitted_idx on public.feedbacks(patient_id, submitted_at desc);

create table public.feedback_media (
  id uuid primary key default gen_random_uuid(),
  feedback_id uuid not null,
  patient_id uuid not null,
  cycle_key text not null,
  kind text not null check (kind in ('front', 'side', 'back', 'diary')),
  path text not null unique,
  mime text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  created_at timestamptz not null default now(),
  foreign key(feedback_id, patient_id, cycle_key) references public.feedbacks(id, patient_id, cycle_key),
  unique(feedback_id, kind),
  check (path like patient_id::text || '/feedback/' || cycle_key || '/' || kind || '-%')
);
create index feedback_media_patient_idx on public.feedback_media(patient_id);

create table public.weekly_review_tasks (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id),
  cycle_key text not null check (cycle_key ~ '^\d{4}-W(0[1-9]|[1-4][0-9]|5[0-3])$'),
  feedback_id uuid,
  status text not null default 'pendente' check (status in ('pendente', 'recebido', 'concluído')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique(patient_id, cycle_key),
  foreign key(feedback_id, patient_id, cycle_key) references public.feedbacks(id, patient_id, cycle_key),
  check ((status = 'pendente' and feedback_id is null and completed_at is null)
    or (status = 'recebido' and feedback_id is not null and completed_at is null)
    or (status = 'concluído' and feedback_id is not null and completed_at is not null)),
  -- The task ID is a capability for exactly one submitted revision. Both IDs
  -- rotate atomically; defer the check until the submission transaction ends.
  foreign key(feedback_id, id) references public.feedbacks(id, review_revision) deferrable initially deferred
);
create index weekly_review_cycle_idx on public.weekly_review_tasks(cycle_key, status);
create index weekly_review_feedback_idx on public.weekly_review_tasks(feedback_id, patient_id, cycle_key);

alter table public.feedbacks enable row level security;
alter table public.feedback_media enable row level security;
alter table public.weekly_review_tasks enable row level security;
create policy feedbacks_read on public.feedbacks for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));
create policy feedback_media_read on public.feedback_media for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));
create policy weekly_review_read on public.weekly_review_tasks for select to authenticated
  using (exists(select 1 from public.patients p where p.id = patient_id));

-- Only the validated server actions may mutate feedbacks, media and review state.
revoke all on public.feedbacks, public.feedback_media, public.weekly_review_tasks from public, anon, authenticated;
grant select on public.feedbacks, public.feedback_media, public.weekly_review_tasks to authenticated;
grant all on public.feedbacks, public.feedback_media, public.weekly_review_tasks to service_role;

create function public.submit_weekly_feedback(p_patient_id uuid, p_data jsonb, p_media jsonb, p_cycle text, p_replace boolean default false)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_feedback uuid;
  v_revision uuid := gen_random_uuid();
  v_now timestamptz := clock_timestamp();
  v_date date := (v_now at time zone 'America/Fortaleza')::date;
  v_cycle text := to_char(v_now at time zone 'America/Fortaleza', 'IYYY-"W"IW');
begin
  -- Lock the parent so simultaneous first submissions cannot overwrite each other.
  perform 1 from public.patients where id = p_patient_id for update;
  if not found then raise exception 'PATIENT_NOT_FOUND'; end if;
  if not exists(select 1 from public.patients p join public.profiles pr on pr.id = p.profile_id
    where p.id = p_patient_id and pr.anamnese_completed_at is not null) then raise exception 'INTAKE_REQUIRED'; end if;
  if not exists(select 1 from public.plans where patient_id = p_patient_id and start_date <= v_date and end_date >= v_date)
    then raise exception 'ACTIVE_PLAN_REQUIRED'; end if;
  if p_cycle is distinct from v_cycle then raise exception 'CYCLE_CHANGED'; end if;

  select id into v_feedback from public.feedbacks where patient_id = p_patient_id and cycle_key = v_cycle;
  if v_feedback is not null and p_replace is distinct from true then raise exception 'FEEDBACK_EXISTS'; end if;
  if v_feedback is null then
    insert into public.feedbacks(patient_id, cycle_key, data, submitted_at, review_revision)
      values(p_patient_id, v_cycle, p_data, v_now, v_revision) returning id into v_feedback;
  else
    update public.feedbacks set data = p_data, submitted_at = v_now, review_revision = v_revision where id = v_feedback;
    delete from public.feedback_media where feedback_id = v_feedback;
  end if;

  insert into public.feedback_media(feedback_id, patient_id, cycle_key, kind, path, mime, size_bytes)
    select v_feedback, p_patient_id, v_cycle, file.kind, file.path, file.mime, file.size_bytes
      from jsonb_to_recordset(p_media) as file(kind text, path text, mime text, size_bytes integer);
  insert into public.weekly_review_tasks(id, patient_id, cycle_key, feedback_id, status)
    values(v_revision, p_patient_id, v_cycle, v_feedback, 'recebido')
    on conflict(patient_id, cycle_key) do update set id = excluded.id, feedback_id = excluded.feedback_id, status = 'recebido', completed_at = null;
  insert into public.engagement_events(patient_id, event_type, reference_id)
    values(p_patient_id, 'feedback_submitted', v_feedback) on conflict do nothing;
  if extract(isodow from v_date) <= 2 then
    insert into public.engagement_events(patient_id, event_type, reference_id)
      values(p_patient_id, 'feedback_on_time', v_feedback) on conflict do nothing;
  end if;
end;
$$;
revoke all on function public.submit_weekly_feedback(uuid, jsonb, jsonb, text, boolean) from public, anon, authenticated;
grant execute on function public.submit_weekly_feedback(uuid, jsonb, jsonb, text, boolean) to service_role;

create function public.complete_weekly_review(p_task_id uuid, p_nutritionist_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  -- A replacement rotates t.id. PostgreSQL rechecks this identity after any
  -- concurrent row lock, so a stale page can never complete the new revision.
  update public.weekly_review_tasks t set status = 'concluído', completed_at = coalesce(t.completed_at, now())
    where t.id = p_task_id and t.status in ('recebido', 'concluído') and exists(
      select 1 from public.patients p join public.profiles pr on pr.id = p.nutritionist_id
      where p.id = t.patient_id and p.nutritionist_id = p_nutritionist_id and pr.role = 'nutritionist');
  if not found then raise exception 'REVIEW_NOT_AVAILABLE'; end if;
end;
$$;
revoke all on function public.complete_weekly_review(uuid, uuid) from public, anon, authenticated;
grant execute on function public.complete_weekly_review(uuid, uuid) to service_role;
