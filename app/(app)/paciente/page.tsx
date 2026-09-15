import Link from 'next/link'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { PlanAlerts } from '@/components/insights/plan-alerts'
export const dynamic = 'force-dynamic'

export default async function PatientPage() {
  const { user } = await requireClinicalUser('patient')
  return <main className="app-shell"><h1>Área do paciente</h1><Link className="login-link" href="/paciente/feedback">Feedback semanal</Link><PlanAlerts recipientId={user.id} /></main>
}
