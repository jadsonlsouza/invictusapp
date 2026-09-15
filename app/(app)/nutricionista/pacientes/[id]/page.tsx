import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate, planStatus } from '@/lib/domain/plans'
import { displayDate } from '@/lib/insights/metrics'
import { clinicalFlags, currentPlan, recordPlanStatus, statusLabels } from '@/lib/insights/patients'
import { MetricInsights } from '@/components/insights/metric-insights'
import { FeedbackCalendar, type CalendarFeedback } from '@/components/insights/feedback-calendar'
import { PhotoComparison, type PhotoSet } from '@/components/insights/photo-comparison'

export default async function PatientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const { data: patient, error: patientError } = await supabase.from('patients').select('id, full_name, email, whatsapp').eq('id', id).eq('nutritionist_id', user.id).maybeSingle()
  if (patientError) throw new Error('Não foi possível carregar o prontuário.')
  if (!patient) notFound()
  const [intakeResult, plansResult, intakeMediaResult] = await Promise.all([
    supabase.from('anamneses').select('data, completed_at').eq('patient_id', id).maybeSingle(),
    supabase.from('plans').select('id, start_date, end_date, duration_months').eq('patient_id', id).order('start_date'),
    supabase.from('anamnese_media').select('kind, path').eq('patient_id', id).neq('kind', 'exam'),
  ])
  if ([intakeResult, plansResult, intakeMediaResult].some(result => result.error)) throw new Error('Não foi possível carregar os registros clínicos.')
  const feedbackMedia: { feedback_id: string; kind: string; path: string }[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('feedback_media').select('feedback_id, kind, path').eq('patient_id', id).order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar as mídias dos feedbacks.')
    feedbackMedia.push(...data)
    if (data.length < 500) break
  }
  const feedbacks: CalendarFeedback[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('feedbacks').select('id, data, submitted_at').eq('patient_id', id).order('submitted_at').order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar os feedbacks.')
    feedbacks.push(...data)
    if (data.length < 500) break
  }
  const intake = intakeResult.data?.completed_at ? intakeResult.data.data as Record<string, unknown> : {}
  const today = fortalezaDate(), plans = plansResult.data ?? [], plan = currentPlan(plans, today)
  const flags = clinicalFlags(intake)
  async function sign(files: { kind: string; path: string }[]) {
    const signed = await Promise.all(files.map(async file => { const { data } = await supabase.storage.from('clinical-media').createSignedUrl(file.path, 300); return data ? { kind: file.kind, url: data.signedUrl } : null }))
    return signed.filter(file => file !== null)
  }
  const sets: PhotoSet[] = [{ id: 'intake', label: 'Anamnese inicial', photos: await sign(intakeResult.data?.completed_at ? intakeMediaResult.data ?? [] : []) }]
  for (const feedback of feedbacks) {
    feedback.media = await sign(feedbackMedia.filter(file => file.feedback_id === feedback.id))
    sets.push({ id: feedback.id, label: `Feedback de ${displayDate(fortalezaDate(new Date(feedback.submitted_at)))}`, photos: feedback.media.filter(file => file.kind !== 'diary') })
  }
  return <main className="clinical-shell"><article className="clinical-card record-card"><Link href="/nutricionista/pacientes">← Pacientes</Link><p className="clinical-kicker">PRONTUÁRIO</p><h1>{patient.full_name}</h1><p>{patient.email} · {patient.whatsapp}</p>
    <section><h2>Plano e objetivo</h2><p>{statusLabels[recordPlanStatus(plan, today)]}{plan && ` · até ${displayDate(plan.end_date)} · ${Math.max(0, planStatus(plan.end_date, today).daysRemaining)} dias restantes`}</p><Link href={`/nutricionista/pacientes/${id}/plano`}>Gerenciar plano e histórico</Link><p>{typeof intake.goal === 'string' ? intake.goal : 'Anamnese ainda não concluída.'}</p>
      <h3>Sinalizações clínicas</h3>{flags.length ? <ul>{flags.map(flag => <li key={flag.label}><strong>{flag.label}:</strong> {flag.detail}</li>)}</ul> : <p>{intakeResult.data?.completed_at ? 'Sem sinalizações informadas.' : 'Aguardando anamnese.'}</p>}
    </section><MetricInsights feedbacks={feedbacks} today={today} initialWeight={intake.currentWeight} />
    <FeedbackCalendar feedbacks={feedbacks} today={today} /><PhotoComparison sets={sets} />
  </article></main>
}
