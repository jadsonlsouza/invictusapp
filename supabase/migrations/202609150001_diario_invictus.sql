-- Migração do Diário Invictus: Metas, Registros Diários, Gamificação, Conquistas e Missões

-- 1. Campos adicionais no perfil do paciente
alter table public.profiles
  add column if not exists timezone text not null default 'America/Sao_Paulo',
  add column if not exists journey_start_date date not null default current_date,
  add column if not exists week_start_day integer not null default 2 check (week_start_day between 0 and 6);

-- 2. Versionamento de Metas (Histórico seguro)
create table if not exists public.goal_versions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  valid_from date not null default current_date,
  valid_until date,
  food_compliance_target_percent numeric not null default 80 check (food_compliance_target_percent between 1 and 100),
  workout_weekly_target integer not null default 5 check (workout_weekly_target between 1 and 7),
  workout_target_duration_minutes integer not null default 60 check (workout_target_duration_minutes > 0),
  cardio_weekly_target_minutes integer not null default 180 check (cardio_weekly_target_minutes >= 0),
  cardio_weekly_target_sessions integer not null default 4 check (cardio_weekly_target_sessions >= 0),
  water_daily_target_ml integer not null default 3000 check (water_daily_target_ml > 0),
  sleep_min_minutes integer not null default 420 check (sleep_min_minutes > 0),
  sleep_ideal_minutes integer not null default 480 check (sleep_ideal_minutes > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists goal_versions_user_valid_idx on public.goal_versions(user_id, valid_from desc);
alter table public.goal_versions enable row level security;
create policy "Users can manage their own goal versions" on public.goal_versions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 3. Definição de Refeições
create table if not exists public.meal_definitions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists meal_definitions_user_order_idx on public.meal_definitions(user_id, display_order);
alter table public.meal_definitions enable row level security;
create policy "Users can manage their own meal definitions" on public.meal_definitions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 4. Planejamento de Treino e Cardio (Schedules)
create table if not exists public.workout_schedule (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday integer not null check (weekday between 0 and 6),
  type text not null check (type in ('training', 'rest')),
  planned_duration_minutes integer not null default 60,
  created_at timestamptz not null default now(),
  unique (user_id, weekday)
);
alter table public.workout_schedule enable row level security;
create policy "Users can manage their own workout schedule" on public.workout_schedule
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.cardio_schedule (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  weekday integer not null check (weekday between 0 and 6),
  planned boolean not null default false,
  planned_duration_minutes integer not null default 30,
  created_at timestamptz not null default now(),
  unique (user_id, weekday)
);
alter table public.cardio_schedule enable row level security;
create policy "Users can manage their own cardio schedule" on public.cardio_schedule
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 5. Registro Diário (Daily Logs)
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  finalized_at timestamptz,
  daily_score numeric check (daily_score between 0 and 100),
  daily_xp integer not null default 0 check (daily_xp >= 0),
  is_invictus_day boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);
create index if not exists daily_logs_user_date_idx on public.daily_logs(user_id, date desc);
alter table public.daily_logs enable row level security;
create policy "Users can manage their own daily logs" on public.daily_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 6. Detalhes de Refeições Diárias (Meal Logs)
create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_definition_id uuid not null references public.meal_definitions(id) on delete cascade,
  status text not null check (status in ('yes', 'partial', 'no', 'free_meal', 'not_applicable')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (daily_log_id, meal_definition_id)
);
create index if not exists meal_logs_daily_idx on public.meal_logs(daily_log_id);
alter table public.meal_logs enable row level security;
create policy "Users can manage their own meal logs" on public.meal_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 7. Detalhes de Treino Diário (Workout Logs)
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null check (status in ('yes', 'no', 'off')),
  duration_minutes integer check (duration_minutes >= 0),
  intensity text check (intensity in ('light', 'moderate', 'intense')),
  muscle_groups text[] not null default '{}',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (daily_log_id)
);
alter table public.workout_logs enable row level security;
create policy "Users can manage their own workout logs" on public.workout_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 8. Detalhes de Cardio Diário (Cardio Logs)
create table if not exists public.cardio_logs (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  performed boolean not null default false,
  activity_type text,
  duration_minutes integer check (duration_minutes >= 0),
  intensity text check (intensity in ('light', 'moderate', 'intense')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (daily_log_id)
);
alter table public.cardio_logs enable row level security;
create policy "Users can manage their own cardio logs" on public.cardio_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 9. Registro de Ingestão de Água (Water Logs)
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0),
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists water_logs_daily_idx on public.water_logs(daily_log_id, logged_at desc);
alter table public.water_logs enable row level security;
create policy "Users can manage their own water logs" on public.water_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 10. Detalhes de Sono Diário (Sleep Logs)
create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  daily_log_id uuid not null references public.daily_logs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sleep_minutes integer check (sleep_minutes >= 0),
  sleep_score integer check (sleep_score between 0 and 100),
  sleep_note integer check (sleep_note between 0 and 10),
  sleep_evaluation text check (sleep_evaluation in ('below_recommended', 'acceptable', 'adequate')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (daily_log_id)
);
alter table public.sleep_logs enable row level security;
create policy "Users can manage their own sleep logs" on public.sleep_logs
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 11. Ledger de XP (Idempotência Estrita)
create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null,
  source_id text not null,
  amount integer not null check (amount >= 0),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, source_type, source_id)
);
create index if not exists xp_events_user_idx on public.xp_events(user_id);
alter table public.xp_events enable row level security;
create policy "Users can read their own xp events" on public.xp_events
  for select to authenticated using (user_id = auth.uid());
create policy "Users can insert/update their own xp events" on public.xp_events
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 12. Catálogo de Conquistas e Badges Desbloqueados
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text not null,
  icon text not null,
  criteria_type text not null,
  criteria_value integer not null default 1,
  xp_reward integer not null default 0
);
alter table public.achievements enable row level security;
create policy "Everyone authenticated can read achievements" on public.achievements
  for select to authenticated using (true);

-- Badges padrão
insert into public.achievements (code, name, description, icon, criteria_type, criteria_value, xp_reward)
values
  ('primeiros_passos', 'Primeiros Passos', 'Finalize o seu primeiro dia de diário.', 'Footprints', 'days_completed', 1, 50),
  ('semana_completa', 'Semana Completa', 'Registre 7 dias consecutivos no diário.', 'Flame', 'streak_days', 7, 100),
  ('invictus_7', '7 Dias Invictus', 'Acumule 7 Dias Invictus na sua jornada.', 'ShieldCheck', 'invictus_days', 7, 150),
  ('invictus_30', '30 Dias Invictus', 'Acumule 30 Dias Invictus.', 'Award', 'invictus_days', 30, 300),
  ('centuriao', 'Centurião', 'Alcance a marca épica de 100 Dias Invictus.', 'Crown', 'invictus_days', 100, 1000),
  ('hidratacao_10', 'Mestre da Hidratação', 'Bata a sua meta de água 10 vezes.', 'Droplet', 'water_goal_count', 10, 80),
  ('maquina_25', 'Máquina de Treino', 'Conclua 25 treinos planejados.', 'Dumbbell', 'workout_count', 25, 200),
  ('motor_1000', 'Motor Turbinado', 'Acumule 1.000 minutos totais de cardio.', 'Zap', 'cardio_minutes', 1000, 250),
  ('disciplina_alimentar', 'Disciplina de Ferro', 'Finalize uma semana com aderência alimentar >= 90%.', 'Apple', 'food_week_compliance', 90, 150),
  ('constancia_30', 'Constância Lendária', 'Registre 30 dias consecutivos no diário.', 'CalendarCheck', 'streak_days', 30, 500),
  ('veterano_nv20', 'Guerreiro Veterano', 'Alcance o Nível 20 na sua jornada.', 'Star', 'level', 20, 300),
  ('invictus_nv50', 'Lenda Invictus', 'Alcance o Nível 50 na sua jornada.', 'Sparkles', 'level', 50, 1000)
on conflict (code) do nothing;

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  earned_at timestamptz not null default now(),
  unique (user_id, achievement_id)
);
alter table public.user_achievements enable row level security;
create policy "Users can read their own earned achievements" on public.user_achievements
  for select to authenticated using (user_id = auth.uid());
create policy "Users can insert their own earned achievements" on public.user_achievements
  for insert to authenticated with check (user_id = auth.uid());

-- 13. Missões Semanais Dinâmicas
create table if not exists public.weekly_missions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start_date date not null,
  mission_type text not null,
  target_value numeric not null,
  current_value numeric not null default 0,
  completed boolean not null default false,
  completed_at timestamptz,
  xp_reward integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, week_start_date, mission_type)
);
create index if not exists weekly_missions_user_week_idx on public.weekly_missions(user_id, week_start_date);
alter table public.weekly_missions enable row level security;
create policy "Users can manage their own weekly missions" on public.weekly_missions
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
