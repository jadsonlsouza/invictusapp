begin;
select plan(31);

insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
('b0000000-0000-4000-8000-000000000001', 'feedback-owner-one@example.test', '{"role":"nutritionist"}', '{}'),
('b0000000-0000-4000-8000-000000000002', 'feedback-owner-two@example.test', '{"role":"nutritionist"}', '{}'),
('b0000000-0000-4000-8000-000000000003', 'feedback-patient-one@example.test', '{}', '{}'),
('b0000000-0000-4000-8000-000000000004', 'feedback-patient-two@example.test', '{}', '{}'),
('b0000000-0000-4000-8000-000000000005', 'feedback-expired@example.test', '{}', '{}');

select public.onboard_patient('b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000001', 'Paciente Feedback Um', 'feedback-patient-one@example.test', '85999999999', (now() at time zone 'America/Fortaleza')::date, 1);
select public.onboard_patient('b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000002', 'Paciente Feedback Dois', 'feedback-patient-two@example.test', '85999999998', (now() at time zone 'America/Fortaleza')::date, 1);
select public.onboard_patient('b0000000-0000-4000-8000-000000000005', 'b0000000-0000-4000-8000-000000000001', 'Paciente Feedback Vencido', 'feedback-expired@example.test', '85999999997', '2020-01-01', 1);
update public.profiles set anamnese_completed_at = now() where id in ('b0000000-0000-4000-8000-000000000003', 'b0000000-0000-4000-8000-000000000004', 'b0000000-0000-4000-8000-000000000005');

select is(to_char('2026-09-14T12:00:00-03:00'::timestamptz at time zone 'America/Fortaleza', 'IYYY-"W"IW'), '2026-W38', 'Monday early feedback belongs to Tuesday cycle');
select is(to_char('2026-09-15T12:00:00-03:00'::timestamptz at time zone 'America/Fortaleza', 'IYYY-"W"IW'), '2026-W38', 'Tuesday uses the same week');
select is(to_char('2026-09-21T02:59:59Z'::timestamptz at time zone 'America/Fortaleza', 'IYYY-"W"IW'), '2026-W38', 'UTC Monday is still local Sunday before 03:00');
select is(to_char('2027-01-01T12:00:00-03:00'::timestamptz at time zone 'America/Fortaleza', 'IYYY-"W"IW'), '2026-W53', 'ISO week-year agrees with application across New Year');

select throws_ok($$select public.submit_weekly_feedback((select id from public.patients where email = 'feedback-expired@example.test'), '{}', '[]', to_char(now() at time zone 'America/Fortaleza', 'IYYY-"W"IW'), false)$$, 'P0001', 'ACTIVE_PLAN_REQUIRED', 'database blocks expired plan even for server calls');
select throws_ok($$select public.submit_weekly_feedback((select id from public.patients where email = 'feedback-patient-one@example.test'), '{}', '[]', '2000-W01', false)$$, 'P0001', 'CYCLE_CHANGED', 'caller cannot forge the cycle');

select lives_ok($$select public.submit_weekly_feedback(id, '{"fastingWeight":75.5}', '[]', to_char(now() at time zone 'America/Fortaleza', 'IYYY-"W"IW'), false) from public.patients where email in ('feedback-patient-one@example.test', 'feedback-patient-two@example.test')$$, 'first submissions create feedbacks transactionally');
select is((select count(*)::int from public.weekly_review_tasks where status = 'recebido'), 2, 'submissions create received review tasks');
select is((select count(*)::int from public.engagement_events where event_type = 'feedback_submitted'), 2, 'submissions create engagement events');
select throws_ok($$select public.submit_weekly_feedback((select id from public.patients where email = 'feedback-patient-one@example.test'), '{"fastingWeight":74}', '[]', to_char(now() at time zone 'America/Fortaleza', 'IYYY-"W"IW'), false)$$, 'P0001', 'FEEDBACK_EXISTS', 'duplicate submission requires confirmation');
select is((select data->>'fastingWeight' from public.feedbacks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), '75.5', 'failed duplicate preserves original answers');
select throws_ok($$select public.complete_weekly_review((select t.id from public.weekly_review_tasks t join public.patients p on p.id = t.patient_id where p.email = 'feedback-patient-one@example.test'), 'b0000000-0000-4000-8000-000000000002')$$, 'P0001', 'REVIEW_NOT_AVAILABLE', 'another nutritionist cannot mark a review complete');
select lives_ok($$select public.complete_weekly_review((select t.id from public.weekly_review_tasks t join public.patients p on p.id = t.patient_id where p.email = 'feedback-patient-one@example.test'), 'b0000000-0000-4000-8000-000000000001')$$, 'assigned nutritionist can complete the review');
select is((select status from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), 'concluído', 'checklist persists completion state');
create temporary table opened_review as select id from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test');
select lives_ok($$select public.submit_weekly_feedback((select id from public.patients where email = 'feedback-patient-one@example.test'), '{"fastingWeight":74}', '[]', to_char(now() at time zone 'America/Fortaleza', 'IYYY-"W"IW'), true)$$, 'confirmed replacement is accepted');
select is((select count(*)::int from public.feedbacks), 2, 'replacement does not add duplicate cycle records');
select is((select status from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), 'recebido', 'replacement reopens completed review');
select isnt((select id from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), (select id from opened_review), 'replacement changes the review identity');
select ok((select bool_and(t.id = f.review_revision) from public.weekly_review_tasks t join public.feedbacks f on f.id = t.feedback_id), 'each review belongs to the currently submitted revision');
select throws_ok($$select public.complete_weekly_review((select id from opened_review), 'b0000000-0000-4000-8000-000000000001')$$, 'P0001', 'REVIEW_NOT_AVAILABLE', 'an open old review cannot complete replaced answers');
select ok((select status = 'recebido' and completed_at is null from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), 'stale completion leaves replacement unreviewed');
select lives_ok($$select public.complete_weekly_review((select id from public.weekly_review_tasks where patient_id = (select id from public.patients where email = 'feedback-patient-one@example.test')), 'b0000000-0000-4000-8000-000000000001')$$, 'opening the current revision allows completion');
select is((select count(*)::int from public.engagement_events where event_type = 'feedback_submitted'), 2, 'replacement does not duplicate engagement credit');

insert into public.feedback_media(feedback_id, patient_id, cycle_key, kind, path, mime, size_bytes)
  select id, patient_id, cycle_key, 'front', patient_id::text || '/feedback/' || cycle_key || '/front-test.jpg', 'image/jpeg', 100 from public.feedbacks;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.feedbacks), 1, 'patient reads only own feedback');
select is((select count(*)::int from public.feedback_media), 1, 'patient reads only own media');
select is((select count(*)::int from public.weekly_review_tasks), 1, 'patient reads only own review');
select throws_ok($$update public.feedbacks set data = '{}'$$, '42501', 'permission denied for table feedbacks', 'browser cannot bypass feedback validation');
select throws_ok($$update public.weekly_review_tasks set status = 'concluído', completed_at = now()$$, '42501', 'permission denied for table weekly_review_tasks', 'patient cannot self-complete review');
select throws_ok($$select public.submit_weekly_feedback('b0000000-0000-4000-8000-000000000003', '{}', '[]', '2026-W38', true)$$, '42501', 'permission denied for function submit_weekly_feedback', 'privileged submission RPC is not public');
select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::int from public.feedbacks), 1, 'nutritionist reads only assigned feedback');
select is((select count(*)::int from public.weekly_review_tasks), 1, 'nutritionist reads only assigned queue');
reset role;
set constraints all immediate;
select * from finish();
rollback;
