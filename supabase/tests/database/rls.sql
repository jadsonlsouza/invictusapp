begin;
select plan(29);

insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
('a0000000-0000-4000-8000-000000000001', 'owner-one@example.test', '{"role":"nutritionist"}', '{}'),
('a0000000-0000-4000-8000-000000000002', 'owner-two@example.test', '{"role":"nutritionist"}', '{}'),
('a0000000-0000-4000-8000-000000000003', 'patient-one@example.test', '{}', '{}'),
('a0000000-0000-4000-8000-000000000004', 'patient-two@example.test', '{}', '{}'),
('a0000000-0000-4000-8000-000000000005', 'requesting-patient@example.test', '{}', '{"full_name":"Paciente Solicitante","whatsapp":"85999999997","goal":"Mais constância","signup_origin":"self_service"}');

select public.onboard_patient('a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'Paciente Um', 'patient-one@example.test', '85999999999', '2026-01-31', 1);
select public.onboard_patient('a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', 'Paciente Dois', 'patient-two@example.test', '85999999998', '2026-01-31', 1);

select is((select end_date from public.plans limit 1), '2026-02-28'::date, 'SQL clamps month end consistently with application');
select is((select count(*)::int from public.anamneses), 2, 'onboarding creates a resumable draft for each patient');
select is((select count(*)::int from public.access_requests), 1, 'self-service signup creates one pending access request without a clinical patient');
select is((select whatsapp from public.access_requests where email = 'requesting-patient@example.test'), '85999999997', 'self-service signup normalizes the WhatsApp number');
select throws_ok($$update public.plans set duration_months = 2$$, 'P0001', 'Plan history is append-only', 'existing plans cannot be rewritten');
select throws_ok($$delete from public.plans$$, 'P0001', 'Plan history is append-only', 'history cannot be deleted');

insert into public.anamnese_media(patient_id, kind, path, mime, size_bytes)
select id, 'front', id::text || '/anamnese/front.jpg', 'image/jpeg', 500 from public.patients;
insert into storage.objects(bucket_id, name) select 'clinical-media', path from public.anamnese_media;

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
select is((select count(*)::int from public.patients), 1, 'patient reads only their own clinical profile');
select is((select count(*)::int from public.plans), 1, 'patient cannot read another plan');
select is((select count(*)::int from public.anamneses), 1, 'patient cannot read another intake');
select is((select count(*)::int from public.anamnese_media), 1, 'patient cannot read another media reference');
select is((select count(*)::int from public.access_requests), 0, 'patient cannot read another person access request');
select is((select count(*)::int from storage.objects where bucket_id = 'clinical-media'), 1, 'patient cannot read another private file');
select throws_ok($$update public.profiles set anamnese_completed_at = now()$$, '42501', 'permission denied for table profiles', 'patient cannot bypass intake gate');
select throws_ok($$update public.anamneses set completed_at = now()$$, '42501', 'permission denied for table anamneses', 'browser cannot skip server validation');
select throws_ok($$select public.complete_anamnese('a0000000-0000-4000-8000-000000000003', '{}')$$, '42501', 'permission denied for function complete_anamnese', 'completion RPC is server-only');
select throws_ok($$insert into public.plans(patient_id, start_date, duration_months, end_date) select id, '2026-03-01', 1, '2026-04-01' from public.patients$$, '42501', 'new row violates row-level security policy for table "plans"', 'patient cannot renew a plan');

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000005', true);
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
select is((select count(*)::int from public.access_requests), 1, 'requesting patient reads only their own request');

select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"a0000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
select is((select count(*)::int from public.patients), 1, 'nutritionist only sees assigned patients');
select is((select count(*)::int from public.access_requests), 1, 'nutritionist can read pending access requests');
select is((select count(*)::int from storage.objects where bucket_id = 'clinical-media'), 1, 'nutritionist only sees assigned private files');
select lives_ok($$insert into public.plans(patient_id, previous_plan_id, start_date, duration_months, end_date) select patient_id, id, '2026-03-01', 1, '2026-04-01' from public.plans$$, 'nutritionist appends a renewal');
select is((select count(*)::int from public.plans), 2, 'renewal preserves old plan');

reset role;
select lives_ok($$select public.approve_access_request(id, 'a0000000-0000-4000-8000-000000000001') from public.access_requests where email = 'requesting-patient@example.test'$$, 'approval creates the clinical patient transactionally');
select is((select count(*)::int from public.patients where email = 'requesting-patient@example.test'), 1, 'approved request becomes a patient of the reviewing nutritionist');
select is((select count(*)::int from public.plans where patient_id = (select id from public.patients where email = 'requesting-patient@example.test')), 0, 'approval does not create a plan');
select is((select status::text from public.access_requests where email = 'requesting-patient@example.test'), 'approved', 'approved request cannot remain pending');
select throws_ok($$select public.approve_access_request(id, 'a0000000-0000-4000-8000-000000000001') from public.access_requests where email = 'requesting-patient@example.test'$$, 'P0001', 'REQUEST_NOT_AVAILABLE', 'the same request cannot be approved twice');
select is((select public from storage.buckets where id = 'clinical-media'), false, 'clinical bucket remains private');
select throws_ok($$insert into public.anamnese_media(patient_id, kind, path, mime, size_bytes) select id, 'exam', id::text || '/anamnese/exam.jpg', 'image/jpeg', 100 from public.patients limit 1$$, '23514', null, 'database rejects non-PDF exam metadata');
select * from finish();
rollback;
