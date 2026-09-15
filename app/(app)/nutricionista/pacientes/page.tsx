import Link from 'next/link'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate } from '@/lib/domain/plans'
import { clinicalFlags, currentPlan, recordPlanStatus, type RecordPlan } from '@/lib/insights/patients'
import { PatientFilters, type PatientSummary } from '@/components/patients/filters'
export const dynamic = 'force-dynamic'

export default async function PatientsPage() {
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const today = fortalezaDate()
  const patients: PatientSummary[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('patients').select('id, full_name, email, plans(id, start_date, end_date, duration_months), anamneses(data, completed_at)').eq('nutritionist_id', user.id).order('full_name').order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar os pacientes.')
    for (const patient of data) {
      const intake = (Array.isArray(patient.anamneses) ? patient.anamneses[0] : patient.anamneses) as { data: Record<string, unknown>; completed_at: string | null } | null
      patients.push({ id: patient.id, name: patient.full_name, email: patient.email, status: recordPlanStatus(currentPlan(patient.plans as RecordPlan[], today), today), flags: clinicalFlags(intake?.completed_at ? intake.data : {}).map(flag => flag.label) })
    }
    if (data.length < 500) break
  }
  return <main className="clinical-shell"><section className="clinical-card review-card"><Link href="/nutricionista">← Painel</Link><div className="review-row-heading"><h1>Pacientes</h1><Link href="/nutricionista/pacientes/novo">Cadastrar paciente</Link></div><PatientFilters patients={patients} /></section></main>
}
