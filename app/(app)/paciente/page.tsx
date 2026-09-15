import { requireClinicalUser } from '@/lib/auth/clinical'
import { createClient } from '@/lib/supabase/server'
import { getDailyData, getUserGoals } from '@/lib/diario/service'
import { getWeekCycleBounds } from '@/lib/diario/calculations'
import { HojeDashboard } from '@/components/diario/hoje-dashboard'

export const dynamic = 'force-dynamic'

export default async function PatientHomePage() {
  const { user } = await requireClinicalUser('patient')
  const supabase = await createClient()

  // Data atual em formato YYYY-MM-DD
  const today = new Date()
  const dateStr = today.toISOString().slice(0, 10)

  const [dailyData, goals] = await Promise.all([
    getDailyData(supabase, user.id, dateStr),
    getUserGoals(supabase, user.id),
  ])

  // Formatação de data em português
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(today)

  // Determina o número da semana
  const bounds = getWeekCycleBounds(dateStr, 2)
  const d = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNumber = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)

  return (
    <HojeDashboard
      dateStr={dateStr}
      formattedDate={formattedDate}
      weekNumber={weekNumber}
      hasGoals={!!goals}
      goals={goals}
      dailyLog={dailyData.dailyLog}
      initialMeals={dailyData.meals}
      initialWorkout={dailyData.workoutLog}
      workoutPlanned={dailyData.workoutPlanned}
      workoutRestPlanned={dailyData.workoutRestPlanned}
      initialCardio={dailyData.cardioLog}
      cardioPlanned={dailyData.cardioPlanned}
      cardioPlannedDuration={dailyData.cardioPlannedDuration}
      waterConsumedMl={dailyData.waterConsumedMl}
      initialSleep={dailyData.sleepLog}
      scoreDetails={dailyData.scoreDetails}
      isFinalized={dailyData.isFinalized}
    />
  )
}
