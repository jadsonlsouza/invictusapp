import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/supabase/server'
import { destinationFor } from '@/lib/auth/destination'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { cycleKeyFor, reviewStateFor } from '@/lib/domain/feedback-cycle'
import { feedbackSchema } from '@/lib/feedback/schema'
import { ReviewRow } from '@/components/feedback/review-row'
import { ArrowLeft, MessageSquare } from 'lucide-react'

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

  const counts = {
    pendente: rows.filter(row => row.status === 'pendente').length,
    recebido: rows.filter(row => row.status === 'recebido').length,
    'concluído': rows.filter(row => row.status === 'concluído').length,
  }

  return (
    <main className="bg-slate-50 min-h-screen p-6">
      <section className="max-w-5xl mx-auto">
        <Link href="/nutricionista" className="inline-flex items-center text-slate-500 hover:text-slate-900 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Painel do nutricionista
        </Link>
        
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <MessageSquare className="w-6 h-6 text-slate-400" />
              Feedbacks da Semana
            </h1>
            <span className="bg-blue-100 text-blue-700 rounded-full px-3 py-1 text-sm font-medium">
              {cycle}
            </span>
          </div>
          <p className="text-sm text-slate-500">
            Terça-feira é a referência do ciclo. Leia as respostas e marque a revisão ao concluir o acompanhamento.
          </p>
        </div>

        <div className="flex gap-3 mb-6">
          <div className="bg-white border border-amber-200 px-4 py-2 rounded-lg flex gap-2 items-center shadow-sm">
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <span className="font-medium text-amber-900">{counts.pendente}</span>
            <span className="text-amber-700 text-sm">pendente</span>
          </div>
          <div className="bg-white border border-blue-200 px-4 py-2 rounded-lg flex gap-2 items-center shadow-sm">
            <span className="w-2 h-2 rounded-full bg-blue-500"></span>
            <span className="font-medium text-blue-900">{counts.recebido}</span>
            <span className="text-blue-700 text-sm">recebido</span>
          </div>
          <div className="bg-white border border-emerald-200 px-4 py-2 rounded-lg flex gap-2 items-center shadow-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="font-medium text-emerald-900">{counts['concluído']}</span>
            <span className="text-emerald-700 text-sm">concluído</span>
          </div>
        </div>

        {rows.length ? (
          <div className="space-y-4 mt-6">
            {rows.map(row => (
              <ReviewRow key={row.patient.id} {...row} />
            ))}
          </div>
        ) : (
          <p className="text-slate-500 bg-white border border-slate-200 rounded-xl p-8 text-center">Nenhum paciente cadastrado ainda.</p>
        )}
      </section>
    </main>
  )
}
