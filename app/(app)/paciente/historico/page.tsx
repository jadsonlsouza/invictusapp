import { requireClinicalUser } from '@/lib/auth/clinical'
import { createClient } from '@/lib/supabase/server'
import { getUserGoals } from '@/lib/diario/service'
import { HistoricoView } from '@/components/diario/historico-view'

export const dynamic = 'force-dynamic'

export default async function PacienteHistoricoPage() {
  const { user } = await requireClinicalUser('patient')
  const supabase = await createClient()

  const [goals, dailyLogsRes] = await Promise.all([
    getUserGoals(supabase, user.id),
    supabase
      .from('daily_logs')
      .select(`
        id,
        date,
        finalized_at,
        daily_score,
        daily_xp,
        is_invictus_day,
        workout_logs(status, duration_minutes),
        cardio_logs(performed, duration_minutes),
        water_logs(amount_ml),
        sleep_logs(sleep_minutes)
      `)
      .eq('user_id', user.id)
      .order('date', { ascending: false }),
  ])

  const mappedLogs = (dailyLogsRes.data || []).map((l: any) => {
    const workout = Array.isArray(l.workout_logs) ? l.workout_logs[0] : l.workout_logs
    const cardio = Array.isArray(l.cardio_logs) ? l.cardio_logs[0] : l.cardio_logs
    const sleep = Array.isArray(l.sleep_logs) ? l.sleep_logs[0] : l.sleep_logs
    const waters = Array.isArray(l.water_logs) ? l.water_logs : []
    const waterSum = waters.reduce((acc: number, curr: any) => acc + (curr?.amount_ml || 0), 0)

    return {
      id: l.id,
      date: l.date,
      finalized_at: l.finalized_at,
      daily_score: l.daily_score,
      daily_xp: l.daily_xp,
      is_invictus_day: l.is_invictus_day,
      workout_status: workout?.status || null,
      cardio_performed: !!cardio?.performed,
      cardio_minutes: cardio?.duration_minutes || null,
      water_amount: waterSum,
      sleep_minutes: sleep?.sleep_minutes || null,
    }
  })

  return <HistoricoView logs={mappedLogs} goals={goals} />
}
