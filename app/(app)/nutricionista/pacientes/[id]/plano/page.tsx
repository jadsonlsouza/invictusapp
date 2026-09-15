import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { RenewPlanForm } from '@/components/patients/renew-plan-form'
import { planStatus } from '@/lib/domain/plans'

export default async function PatientPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const { data: patient } = await supabase.from('patients').select('id, full_name').eq('id', id).eq('nutritionist_id', user.id).single()
  if (!patient) notFound()
  const { data: plans, error } = await supabase.from('plans').select('id, start_date, end_date, duration_months').eq('patient_id', id).order('created_at', { ascending: false })
  if (error) throw new Error('Não foi possível carregar os planos.')
  const latest = plans?.[0]
  const status = latest ? planStatus(latest.end_date) : null
  return <main className="clinical-shell"><div className="clinical-card"><Link href="/nutricionista">← Painel</Link><h1>Plano de {patient.full_name}</h1>{status && <p>{status.status === 'expired' ? 'Vencido' : status.status === 'expiring' ? 'Próximo do vencimento' : 'Ativo'} · {status.daysRemaining} dias restantes</p>}{latest && <RenewPlanForm patientId={id} previousPlanId={latest.id} />}<h2>Histórico de períodos</h2><ul className="plan-history">{plans?.map(plan => <li key={plan.id}>{plan.start_date.split('-').reverse().join('/')} → {plan.end_date.split('-').reverse().join('/')} · {plan.duration_months} meses</li>)}</ul></div></main>
}
