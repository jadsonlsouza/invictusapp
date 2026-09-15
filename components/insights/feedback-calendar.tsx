'use client'
import { useState } from 'react'
import Image from 'next/image'
import { fortalezaDate } from '@/lib/domain/plans'
import { displayDate, type MetricFeedback } from '@/lib/insights/metrics'
import { FeedbackAnswers } from '@/components/feedback/answers'
import { feedbackSchema } from '@/lib/feedback/schema'

export type CalendarFeedback = MetricFeedback & { id: string; media?: { kind: string; url: string }[] }
const answerLabels: Record<string, string> = { fastingWeight: 'Peso em jejum (kg)', adherence: 'Adesão (%)', adherenceReason: 'Motivo da adesão', sleepHours: 'Horas de sono', sleepQuality: 'Qualidade do sono', appetite: 'Apetite', mostHungryMeal: 'Refeição com mais fome', leastHungryMeal: 'Refeição com menos fome', waterLiters: 'Água (L/dia)', bowelFrequency: 'Frequência intestinal', trainingPerformance: 'Desempenho no treino', cardioDays: 'Dias de cardio', cardioMinutes: 'Minutos de cardio', newMedication: 'Medicação nova', medicationDetails: 'Detalhes da medicação', needsAdjustment: 'Precisa de ajuste', adjustmentDetails: 'Detalhes do ajuste', notes: 'Relato' }
export function FeedbackDetails({ feedback }: { feedback: CalendarFeedback }) {
  const parsed = feedbackSchema.safeParse(feedback.data)
  const mediaLabels: Record<string, string> = { front: 'Foto de frente', side: 'Foto de lado', back: 'Foto de costas', diary: 'Imagem do diário alimentar' }
  return <article>{parsed.success ? <FeedbackAnswers data={parsed.data} /> : <dl className="feedback-answers">{Object.entries(feedback.data).filter(([key, value]) => answerLabels[key] && (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')).map(([key, value]) => <div key={key}><dt>{answerLabels[key]}</dt><dd>{typeof value === 'boolean' ? value ? 'Sim' : 'Não' : String(value)}</dd></div>)}</dl>}
    <h4>Mídias do feedback</h4>{feedback.media?.length ? <><div className="comparison-grid">{feedback.media.map(file => <figure key={file.url}><Image unoptimized width={480} height={640} src={file.url} alt={mediaLabels[file.kind] ?? 'Imagem do feedback'} className="comparison-photo" /><figcaption>{mediaLabels[file.kind] ?? 'Imagem do feedback'}</figcaption></figure>)}</div><p className="clinical-hint">Se as imagens expirarem, atualize a página para carregá-las novamente.</p></> : <p>Nenhuma mídia disponível neste feedback.</p>}
  </article>
}
export function FeedbackCalendar({ feedbacks, today }: { feedbacks: CalendarFeedback[]; today: string }) {
  const [month, setMonth] = useState(today.slice(0, 7))
  const [selected, setSelected] = useState<string | null>(null)
  const first = new Date(`${month}-01T12:00:00Z`)
  const total = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  const selectedFeedbacks = feedbacks.filter(item => fortalezaDate(new Date(item.submitted_at)) === selected)
  const move = (amount: number) => { const date = new Date(first); date.setUTCMonth(date.getUTCMonth() + amount); setMonth(date.toISOString().slice(0, 7)); setSelected(null) }
  return <section aria-label="Calendário de feedbacks"><h2>Calendário de feedbacks</h2><p className="clinical-hint">Dias verdes têm feedback. Selecione um dia para abrir as respostas.</p>
    <div className="calendar-heading"><button type="button" onClick={() => move(-1)} aria-label="Mês anterior">←</button><h3>{first.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Fortaleza' })}</h3><button type="button" onClick={() => move(1)} aria-label="Próximo mês">→</button></div>
    <div className="feedback-calendar">{['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => <span key={day}>{day}</span>)}
      {Array.from({ length: first.getUTCDay() }, (_, i) => <span key={`empty-${i}`} />)}
      {Array.from({ length: total }, (_, i) => { const date = `${month}-${String(i + 1).padStart(2, '0')}`; const hasFeedback = feedbacks.some(item => fortalezaDate(new Date(item.submitted_at)) === date); return <button key={date} type="button" disabled={!hasFeedback} className={hasFeedback ? 'feedback-day' : 'empty-day'} aria-label={`${displayDate(date)}${hasFeedback ? ' — feedback recebido' : ' — sem feedback'}`} aria-pressed={selected === date} onClick={() => setSelected(date)}>{i + 1}</button> })}
    </div>
    {selected && <div className="feedback-detail" aria-live="polite"><h3>Feedback de {displayDate(selected)}</h3>{selectedFeedbacks.map(item => <FeedbackDetails key={item.id} feedback={item} />)}</div>}
  </section>
}
