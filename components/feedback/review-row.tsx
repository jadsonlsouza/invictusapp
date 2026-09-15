'use client'

import { useState, useTransition } from 'react'
import { completeWeeklyReview } from '@/app/(app)/nutricionista/feedbacks/actions'
import { whatsappUrl } from '@/lib/domain/feedback-cycle'
import type { FeedbackData } from '@/lib/feedback/schema'
import { FeedbackAnswers } from './answers'

export function ReviewRow({ patient, taskId, status, stale, feedback, submittedAt, media }: {
  patient: { id: string; full_name: string; whatsapp: string }; taskId?: string;
  status: 'pendente' | 'recebido' | 'concluído'; feedback?: FeedbackData; submittedAt?: string;
  stale: boolean;
  media: { kind: string; url: string }[];
}) {
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const labels: Record<string, string> = { front: 'Frente', side: 'Lado', back: 'Costas', diary: 'Diário alimentar' }
  return <li className="review-row">
    <div className="review-row-heading"><h2>{patient.full_name}</h2><span className={`review-status review-status-${status}`}>{status}</span></div>
    {submittedAt && <p className="clinical-hint">Enviado em {new Date(submittedAt).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}</p>}
    {feedback && <details><summary>Respostas e imagens</summary><FeedbackAnswers data={feedback} /><div className="feedback-media-links">{media.map(file => <a key={file.kind} href={file.url} target="_blank" rel="noreferrer">Ver {labels[file.kind] ?? file.kind}</a>)}</div>{feedback.media.length > media.length && <p className="clinical-hint">Uma imagem não pôde ser carregada. Atualize a página para tentar novamente.</p>}</details>}
    <div className="review-actions"><label className="clinical-toggle"><input type="checkbox" aria-label={`Concluir revisão de ${patient.full_name}`} checked={status === 'concluído'} disabled={pending || !taskId || status !== 'recebido'} onChange={() => {
      if (!taskId) return
      startTransition(async () => {
        setError('')
        try { await completeWeeklyReview(taskId) }
        catch { setError('Esta revisão pode ter sido substituída. Atualize a página para ler o feedback atual antes de concluir.') }
      })
    }} />{pending ? 'Salvando…' : 'Revisão concluída'}</label>
    <a href={whatsappUrl(patient.whatsapp, `Olá, ${patient.full_name}! Vamos conversar sobre seu acompanhamento Invictus?`)} target="_blank" rel="noreferrer">Abrir WhatsApp</a></div>
    {status === 'pendente' && <p className="clinical-hint">Aguardando o feedback do paciente.</p>}
    {stale && <p role="alert">O feedback foi atualizado durante o carregamento. Atualize a página para revisar as respostas atuais.</p>}
    {error && <p role="alert">{error}</p>}
  </li>
}
