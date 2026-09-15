import { calendarDate, fortalezaDate, planStatus } from '@/lib/domain/plans'

export type AlertPlan = { id: string; patient_id: string; end_date: string; patients: { profile_id: string; nutritionist_id: string; full_name: string } }
export type PlanAlert = { recipient_id: string; patient_id: string; plan_id: string; kind: string; window_date: string; message: string }
export function shouldAlert(asOf: string, endDate: string) { return planStatus(endDate, asOf).daysRemaining === 7 }
export function planAlertMessage(name: string, endDate: string, today = fortalezaDate()) {
  const days = planStatus(endDate, today).daysRemaining
  const countdown = days === 0 ? 'Vence hoje.' : days === 1 ? 'Falta 1 dia para o vencimento.' : days < 0 ? 'Plano vencido.' : `Faltam ${days} dias para o vencimento.`
  return `O plano de ${name} vence em ${endDate.split('-').reverse().join('/')}. ${countdown}`
}
const alertKey = (row: PlanAlert) => `${row.recipient_id}:${row.plan_id}:${row.kind}:${row.window_date}`

export function planAlertRows(plans: AlertPlan[], asOf: string, existing: PlanAlert[] = []): PlanAlert[] {
  const seen = new Set(existing.map(alertKey))
  return plans.flatMap(plan => !shouldAlert(asOf, plan.end_date) ? [] : [plan.patients.profile_id, plan.patients.nutritionist_id].flatMap(recipient => {
    const row: PlanAlert = { recipient_id: recipient, patient_id: plan.patient_id, plan_id: plan.id, kind: 'plan_expiring_7_days', window_date: plan.end_date,
      message: `O plano de ${plan.patients.full_name} vence em ${plan.end_date.split('-').reverse().join('/')}. Faltam 7 dias para o vencimento.` }
    if (seen.has(alertKey(row))) return []
    seen.add(alertKey(row))
    return [row]
  }))
}

/** The admin client is loaded only by this server operation, never by UI components. */
export async function createPlanAlerts(asOf = fortalezaDate()): Promise<number> {
  const { createAdminClient } = await import('@/lib/supabase/admin')
  const admin = createAdminClient()
  const end = calendarDate(asOf)
  end.setUTCDate(end.getUTCDate() + 7)
  let created = 0
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await admin.from('plans').select('id, patient_id, end_date, patients!inner(profile_id, nutritionist_id, full_name)').eq('end_date', end.toISOString().slice(0, 10)).order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível consultar os planos.')
    const plans = data as unknown as AlertPlan[]
    const rows = planAlertRows(plans, asOf)
    if (rows.length) {
      const result = await admin.from('notifications').upsert(rows, { onConflict: 'recipient_id,plan_id,kind,window_date', ignoreDuplicates: true }).select('id')
      if (result.error) throw new Error('Não foi possível registrar os alertas.')
      created += result.data?.length ?? 0
    }
    if (plans.length < 500) return created
  }
}
