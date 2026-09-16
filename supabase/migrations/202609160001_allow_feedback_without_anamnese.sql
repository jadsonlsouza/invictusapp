-- Intake enriches the clinical record but is not required to start the weekly routine.
create or replace function public.submit_weekly_feedback(p_patient_id uuid, p_data jsonb, p_media jsonb, p_cycle text, p_replace boolean default false)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  v_feedback uuid;
  v_revision uuid := gen_random_uuid();
  v_now timestamptz := clock_timestamp();
  v_date date := (v_now at time zone 'America/Fortaleza')::date;
  v_cycle text := to_char(v_now at time zone 'America/Fortaleza', 'IYYY-"W"IW');
begin
  perform 1 from public.patients where id = p_patient_id for update;
  if not found then raise exception 'PATIENT_NOT_FOUND'; end if;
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
