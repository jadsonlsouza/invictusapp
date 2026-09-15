import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/supabase/server'
import { destinationFor } from '@/lib/auth/destination'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { cycleKeyFor, reviewStateFor } from '@/lib/domain/feedback-cycle'
import { feedbackSchema } from '@/lib/feedback/schema'
import { ReviewRow } from '@/components/feedback/review-row'

export const dynamic = 'force-dynamic'

export default async function WeeklyFeedbacksPage() {
  const profile = await requireProfile()
  if (profile.role !== 'nutritionist') redirect(destinationFor(profile))
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const cycle = cycleKeyFor(new Date())
  const [patientsResult, tasksResult, feedbacksResult] = await Promise.all([
    supabase.from('patients').select('id, full_name, whatsapp').eq('nutritionist_id', user.id).order('full_name'),
    supabase.from('weekly_review_tasks').select('id, patient_id, status').eq('cycle_key', cycle),
    supabase.from('feedbacks').select('patient_id, data, submitted_at, review_revision').eq('cycle_key', cycle),
  ])
  if (patientsResult.error || tasksResult.error || feedbacksResult.error) throw new Error('Não foi possível carregar a fila. Atualize a página para tentar novamente.')
  const rows = await Promise.all((patientsResult.data ?? []).map(async patient => {
    const task = tasksResult.data?.find(item => item.patient_id === patient.id)
    const feedback = feedbacksResult.data?.find(item => item.patient_id === patient.id)
    const review = reviewStateFor(task, feedback?.review_revision)
    const parsed = feedbackSchema.safeParse(feedback?.data)
    const media = parsed.success ? await Promise.all(parsed.data.media.map(async file => {
      const { data } = await supabase.storage.from('clinical-media').createSignedUrl(file.path, 300)
      return data ? { kind: file.kind, url: data.signedUrl } : null
    })) : []
    return { patient, ...review, feedback: parsed.success ? parsed.data : undefined, submittedAt: feedback?.submitted_at, media: media.filter(file => file !== null) }
  }))
  return <main className="clinical-shell"><section className="clinical-card review-card">
    <Link href="/nutricionista">← Painel do nutricionista</Link><p className="clinical-kicker">REVISÃO SEMANAL · {cycle}</p><h1>Feedbacks da semana</h1>
    <p className="clinical-hint">Terça-feira é a referência do ciclo. Leia as respostas e marque a revisão ao concluir o acompanhamento.</p>
    <div className="review-counts">{(['pendente', 'recebido', 'concluído'] as const).map(status => <span key={status}>{rows.filter(row => row.status === status).length} {status}</span>)}</div>
    {rows.length ? <ul className="review-list">{rows.map(row => <ReviewRow key={row.patient.id} {...row} />)}</ul> : <p>Nenhum paciente cadastrado ainda.</p>}
  </section></main>
}
