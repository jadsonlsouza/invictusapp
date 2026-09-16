import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/supabase/server'
import { destinationFor } from '@/lib/auth/destination'
import PatientAssessmentForm from '@/components/feedback/new-wizard'
import { requireFeedbackPatient } from '@/lib/feedback/patient'
import { cycleKeyFor } from '@/lib/domain/feedback-cycle'
import { feedbackSchema } from '@/lib/feedback/schema'
import Link from 'next/link'
import { FeedbackAnswers } from '@/components/feedback/answers'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { PendingApprovalCard } from '@/components/patient/pending-approval-card'

export const dynamic = 'force-dynamic'

export default async function FeedbackPage() {
  const profile = await requireProfile()
  if (destinationFor(profile) !== '/paciente') redirect(destinationFor(profile))

  const pendingContext = await requireClinicalUser('patient')
  const { data: linkedPatient } = await pendingContext.supabase
    .from('patients')
    .select('id')
    .eq('profile_id', pendingContext.user.id)
    .maybeSingle()
  if (!linkedPatient) {
    return <main className="clinical-shell"><section className="clinical-card intake-card"><PendingApprovalCard status="pending" /></section></main>
  }
  
  const { patient, supabase, hasActivePlan } = await requireFeedbackPatient(false)
  const cycleKey = cycleKeyFor(new Date())
  const { data: feedbacks, error } = await supabase.from('feedbacks').select('id, cycle_key, submitted_at, data').eq('patient_id', patient.id).order('submitted_at', { ascending: false }).limit(52)
  if (error) throw new Error('Não foi possível carregar seus feedbacks. Atualize a página para tentar novamente.')
  
  const existing = feedbackSchema.safeParse(feedbacks?.find(feedback => feedback.cycle_key === cycleKey)?.data)
  
  if (!hasActivePlan) {
    return (
       <main className="clinical-shell"><section className="clinical-card intake-card">
        <Link href="/paciente">← Painel do paciente</Link><p className="clinical-kicker">ACOMPANHAMENTO INVICTUS</p><h1>Feedback semanal</h1>
        <p role="alert" className="feedback-notice">Seu plano não está ativo. Fale com seu nutricionista para renovar e voltar a enviar feedbacks. Seu histórico continua disponível abaixo.</p>
        <section className="feedback-history"><h2>Seus últimos feedbacks</h2>{!feedbacks?.length && <p className="clinical-hint">Você ainda não enviou feedbacks.</p>}{feedbacks?.map(feedback => {
          const parsed = feedbackSchema.safeParse(feedback.data)
          return <details key={feedback.id}><summary>{feedback.cycle_key} · {new Date(feedback.submitted_at).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}</summary>{parsed.success ? <FeedbackAnswers data={parsed.data} /> : <p>Este registro estará disponível no prontuário.</p>}</details>
        })}</section>
      </section></main>
    )
  }

  return <PatientAssessmentForm cycleKey={cycleKey} existing={existing.success ? existing.data : undefined} />
}
