import { planStatus } from '@/lib/domain/plans'

export type RecordPlan = { id: string; start_date: string; end_date: string; duration_months: number }
export const statusLabels = { active: 'Ativo', expiring: 'Próximo do vencimento', expired: 'Vencido', scheduled: 'Agendado', none: 'Sem plano' }
export function currentPlan(plans: RecordPlan[], today: string) {
  const started = plans.filter(plan => plan.start_date <= today).sort((a, b) => b.end_date.localeCompare(a.end_date))
  return started[0] ?? [...plans].sort((a, b) => a.start_date.localeCompare(b.start_date))[0]
}
export function recordPlanStatus(plan: RecordPlan | undefined, today: string): keyof typeof statusLabels {
  return !plan ? 'none' : plan.start_date > today ? 'scheduled' : planStatus(plan.end_date, today).status
}
export function clinicalFlags(data: Record<string, unknown>) {
  return [['hasDisease', 'Doenças', 'diseases'], ['hasSurgery', 'Cirurgias', 'surgeries'], ['takesMedication', 'Medicação', 'medications'], ['hasAllergy', 'Alergias', 'allergies'], ['hasRestriction', 'Restrições', 'restrictions']].flatMap(([flag, label, field]) => {
    if (data[flag] !== true) return []
    const value = data[field]
    return [{ label, detail: Array.isArray(value) ? value.join(', ') : typeof value === 'string' ? value : 'Informado na anamnese' }]
  })
}
