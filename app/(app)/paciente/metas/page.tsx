import { requireClinicalUser } from '@/lib/auth/clinical'
import { createClient } from '@/lib/supabase/server'
import { getUserGoals, getMealDefinitions, getSchedules } from '@/lib/diario/service'
import { MetasForm } from '@/components/diario/metas-form'

export const dynamic = 'force-dynamic'

export default async function PacienteMetasPage() {
  const { user } = await requireClinicalUser('patient')
  const supabase = await createClient()

  const [profileRes, goals, meals, schedules] = await Promise.all([
    supabase.from('profiles').select('full_name, timezone, week_start_day').eq('id', user.id).maybeSingle(),
    getUserGoals(supabase, user.id),
    getMealDefinitions(supabase, user.id),
    getSchedules(supabase, user.id),
  ])

  return (
    <MetasForm
      initialProfile={{
        name: profileRes.data?.full_name || '',
        timezone: profileRes.data?.timezone || 'America/Sao_Paulo',
        week_start_day: profileRes.data?.week_start_day ?? 2,
      }}
      initialGoals={goals}
      initialMeals={meals}
      initialWorkoutSchedule={schedules.workoutSchedule}
      initialCardioSchedule={schedules.cardioSchedule}
    />
  )
}
