import Link from 'next/link'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { PlanAlerts } from '@/components/insights/plan-alerts'
export const dynamic = 'force-dynamic'

export default async function NutritionistPage() {
  const { user } = await requireClinicalUser('nutritionist')
  return <main className="app-shell"><h1>Área da nutricionista</h1><div className="review-actions"><Link className="login-link" href="/nutricionista/pacientes">Pacientes</Link><Link className="login-link" href="/nutricionista/pacientes/novo">Cadastrar paciente</Link><Link className="login-link" href="/nutricionista/feedbacks">Feedbacks da semana</Link></div><PlanAlerts recipientId={user.id} nutritionist /></main>
}
