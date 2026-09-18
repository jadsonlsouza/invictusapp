import { requireClinicalUser } from '@/lib/auth/clinical'
import { getDailyData } from '@/lib/diario/service'
import { getWeekCycleBounds } from '@/lib/diario/calculations'
import { HojeDashboard } from '@/components/diario/hoje-dashboard'
import { fortalezaDate } from '@/lib/domain/plans'

export const dynamic = 'force-dynamic'

interface PageProps {
  searchParams?: Promise<{ date?: string }>
}

export default async function PatientHomePage(props: PageProps) {
  const { user, supabase } = await requireClinicalUser('patient')
  const searchParams = props.searchParams ? await props.searchParams : {}

  // Data de hoje em Fortaleza (só vira após 23:59:59 local)
  const todayStr = fortalezaDate()

  // Suporte à seleção de data retroativa pelo histórico (?date=YYYY-MM-DD)
  const requestedDate = typeof searchParams?.date === 'string' ? searchParams.date.trim() : undefined
  const isValidDate = requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate)
  const dateStr = isValidDate ? requestedDate : todayStr
  const isViewingPastOrFuture = dateStr !== todayStr

  const dailyData = await getDailyData(supabase, user.id, dateStr)
  const goals = dailyData.goals

  // Formatação de data em português
  const targetDateObj = new Date(`${dateStr}T12:00:00Z`)
  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(targetDateObj)

  // Determina o número da semana
  const bounds = getWeekCycleBounds(dateStr, 2)
  const d = new Date(targetDateObj)
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const weekNumber = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)

  // Navegação rápida de dias
  const prevDateObj = new Date(targetDateObj)
  prevDateObj.setUTCDate(prevDateObj.getUTCDate() - 1)
  const prevDateStr = prevDateObj.toISOString().slice(0, 10)

  const nextDateObj = new Date(targetDateObj)
  nextDateObj.setUTCDate(nextDateObj.getUTCDate() + 1)
  const nextDateStr = nextDateObj.toISOString().slice(0, 10)
  const canGoNext = dateStr < todayStr

  return (
    <HojeDashboard
      dateStr={dateStr}
      todayStr={todayStr}
      isViewingPastOrFuture={isViewingPastOrFuture}
      prevDateStr={prevDateStr}
      nextDateStr={canGoNext ? nextDateStr : null}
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
