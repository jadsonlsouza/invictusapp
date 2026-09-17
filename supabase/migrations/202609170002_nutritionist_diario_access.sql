-- Permissão para nutricionistas visualizarem dados do Diário Invictus de todos os pacientes

create policy "Nutritionists can view goal versions"
  on public.goal_versions for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view meal definitions"
  on public.meal_definitions for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view workout schedules"
  on public.workout_schedule for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view cardio schedules"
  on public.cardio_schedule for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view daily logs"
  on public.daily_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view meal logs"
  on public.meal_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view workout logs"
  on public.workout_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view cardio logs"
  on public.cardio_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view water logs"
  on public.water_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view sleep logs"
  on public.sleep_logs for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view xp events"
  on public.xp_events for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view user achievements"
  on public.user_achievements for select
  to authenticated
  using (public.is_nutritionist());

create policy "Nutritionists can view weekly missions"
  on public.weekly_missions for select
  to authenticated
  using (public.is_nutritionist());
