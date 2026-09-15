import { requireClinicalUser } from '@/lib/auth/clinical'
import { createClient } from '@/lib/supabase/server'
import { getUserGoals, getWeeklySummaries } from '@/lib/diario/service'
import { AnaliseDashboard } from '@/components/diario/analise-dashboard'

export const dynamic = 'force-dynamic'

export default async function PacienteAnalisePage() {
  const { user } = await requireClinicalUser('patient')
  const supabase = await createClient()

  const [goals, summaries] = await Promise.all([
    getUserGoals(supabase, user.id),
    getWeeklySummaries(supabase, user.id, 12),
  ])

  return (
    <AnaliseDashboard
      weeks={summaries.weeks}
      generalPeriodAverage={summaries.generalPeriodAverage}
      foodComplianceTarget={goals?.food_compliance_target_percent || 80}
      waterTargetMl={goals?.water_daily_target_ml || 3000}
    />
  )
}
