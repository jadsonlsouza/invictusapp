begin;
select plan(6);
insert into auth.users(id, email, raw_app_meta_data, raw_user_meta_data) values
('c0000000-0000-4000-8000-000000000001', 'alert-owner@example.test', '{"role":"nutritionist"}', '{}'),
('c0000000-0000-4000-8000-000000000002', 'alert-patient@example.test', '{}', '{}'),
('c0000000-0000-4000-8000-000000000003', 'alert-other@example.test', '{"role":"nutritionist"}', '{}');
select public.onboard_patient('c0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Paciente Alerta', 'alert-patient@example.test', '85999999999', '2026-09-30', 1);

insert into public.notifications(recipient_id, patient_id, plan_id, kind, window_date, message)
select recipient, p.patient_id, p.id, 'plan_expiring_7_days', p.end_date, 'Plano vence em 7 dias'
from public.plans p join public.patients pt on pt.id = p.patient_id
cross join lateral unnest(array[pt.profile_id, pt.nutritionist_id]) recipient
where pt.email = 'alert-patient@example.test'
on conflict(recipient_id, plan_id, kind, window_date) do nothing;
insert into public.notifications(recipient_id, patient_id, plan_id, kind, window_date, message)
select recipient_id, patient_id, plan_id, kind, window_date, message from public.notifications
where kind = 'plan_expiring_7_days'
on conflict(recipient_id, plan_id, kind, window_date) do nothing;
select is((select count(*)::int from public.notifications where kind = 'plan_expiring_7_days'), 2, 'retry creates one alert per recipient and immutable plan period');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000002', true);
select is((select count(*)::int from public.notifications), 1, 'patient only sees their own alert');
select throws_ok($$insert into public.notifications(recipient_id, patient_id, plan_id, kind, window_date, message) select recipient_id, patient_id, plan_id, kind, window_date, message from public.notifications$$, '42501', 'permission denied for table notifications', 'browser cannot manufacture alerts');
select throws_ok($$update public.notifications set message = 'Forged'$$, '42501', 'permission denied for table notifications', 'browser cannot change alert content');
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000001', true);
select is((select count(*)::int from public.notifications), 1, 'nutritionist sees their own copy');
select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', true);
select is((select count(*)::int from public.notifications), 0, 'another nutritionist sees no alerts');
reset role;
select * from finish();
rollback;
