import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate, planStatus } from '@/lib/domain/plans'
import { currentPlan, type RecordPlan } from '@/lib/insights/patients'
import { PlansManager, type PatientPlanSummary } from '@/components/nutritionist/plans-manager'

export const dynamic = 'force-dynamic'

export default async function NutritionistPlansPage() {
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const today = fortalezaDate()

  const { data: patients, error } = await supabase
    .from('patients')
    .select('id, full_name, email, whatsapp, plans(id, start_date, end_date, duration_months, created_at)')
    .eq('nutritionist_id', user.id)
    .order('full_name')

  if (error) throw new Error('Não foi possível carregar a lista de planos.')

  const plansList: PatientPlanSummary[] = (patients || []).map(p => {
    const rawPlans = (p.plans as RecordPlan[]) || []
    const active = currentPlan(rawPlans, today)
    const statusInfo = active ? planStatus(active.end_date, today) : null

    let progressPercent = 0
    if (active) {
      const startTime = new Date(active.start_date).getTime()
      const endTime = new Date(active.end_date).getTime()
      const nowTime = new Date(today).getTime()
      const totalDuration = endTime - startTime
      if (totalDuration > 0) {
        progressPercent = Math.min(100, Math.max(0, Math.round(((nowTime - startTime) / totalDuration) * 100)))
      }
    }

    return {
      patientId: p.id,
      name: p.full_name,
      email: p.email,
      whatsapp: p.whatsapp,
      planId: active?.id,
      startDate: active?.start_date,
      endDate: active?.end_date,
      durationMonths: active?.duration_months,
      daysRemaining: statusInfo?.daysRemaining,
      status: statusInfo?.status || 'none',
      progressPercent
    }
  })

  return (
    <main className="bg-slate-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-7xl mx-auto">
        <PlansManager plansList={plansList} />
      </div>
    </main>
  )
}
