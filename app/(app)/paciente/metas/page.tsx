import { requireClinicalUser } from '@/lib/auth/clinical'
import { getMealDefinitions, getSchedules } from '@/lib/diario/service'
import { getPatientGoals } from '@/lib/diario/queries'
import { MetasForm } from '@/components/diario/metas-form'

export const dynamic = 'force-dynamic'

export default async function PacienteMetasPage() {
  const { user, supabase, profile } = await requireClinicalUser('patient')

  const [goals, meals, schedules] = await Promise.all([
    getPatientGoals(supabase, user.id),
    getMealDefinitions(supabase, user.id),
    getSchedules(supabase, user.id),
  ])

  return (
    <MetasForm
      initialProfile={{
        name: profile.full_name || '',
        timezone: profile.timezone || 'America/Sao_Paulo',
        week_start_day: profile.week_start_day ?? 2,
      }}
      initialGoals={goals}
      initialMeals={meals}
      initialWorkoutSchedule={schedules.workoutSchedule}
      initialCardioSchedule={schedules.cardioSchedule}
    />
  )
}
