'use client'

import { useState, useTransition } from 'react'
import { completeWeeklyReview } from '@/app/(app)/nutricionista/feedbacks/actions'
import { whatsappUrl } from '@/lib/domain/feedback-cycle'
import type { FeedbackData } from '@/lib/feedback/schema'
import { FeedbackAnswers } from './answers'
import { MessageSquare } from 'lucide-react'

export function ReviewRow({ patient, taskId, status, stale, feedback, submittedAt, media }: {
  patient: { id: string; full_name: string; whatsapp: string }; taskId?: string;
  status: 'pendente' | 'recebido' | 'concluído'; feedback?: FeedbackData; submittedAt?: string;
  stale: boolean;
  media: { kind: string; url: string }[];
}) {
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()
  const labels: Record<string, string> = { front: 'Frente', side: 'Lado', back: 'Costas', diary: 'Diário alimentar' }
  
  const statusColors = {
    'pendente': 'bg-amber-100 text-amber-700',
    'recebido': 'bg-blue-100 text-blue-700',
    'concluído': 'bg-emerald-100 text-emerald-700'
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 hover:shadow-sm transition-shadow">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-slate-900">{patient.full_name}</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColors[status]}`}>
          {status}
        </span>
      </div>
      
      {submittedAt && (
        <p className="text-sm text-slate-500 mt-1">
          Enviado em {new Date(submittedAt).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}
        </p>
      )}

      {feedback && (
        <details className="mt-3 bg-slate-50 rounded-lg p-4 group">
          <summary className="cursor-pointer font-medium text-slate-700 hover:text-slate-900">
            Respostas e imagens
          </summary>
          <div className="mt-4">
            <FeedbackAnswers data={feedback} />
            <div className="flex flex-wrap gap-2 mt-4">
              {media.map(file => (
                <a 
                  key={file.kind} 
                  href={file.url} 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded text-sm font-medium transition-colors"
                >
                  Ver {labels[file.kind] ?? file.kind}
                </a>
              ))}
            </div>
            {feedback.media.length > media.length && (
              <p className="text-sm text-slate-500 mt-2">Uma imagem não pôde ser carregada. Atualize a página para tentar novamente.</p>
            )}
          </div>
        </details>
      )}

      <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100">
        <label className="flex items-center gap-2 cursor-pointer">
          <input 
            type="checkbox" 
            className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 accent-blue-600"
            aria-label={`Concluir revisão de ${patient.full_name}`} 
            checked={status === 'concluído'} 
            disabled={pending || !taskId || status !== 'recebido'} 
            onChange={() => {
              if (!taskId) return
              startTransition(async () => {
                setError('')
                try { await completeWeeklyReview(taskId) }
                catch { setError('Esta revisão pode ter sido substituída. Atualize a página para ler o feedback atual antes de concluir.') }
              })
            }} 
          />
          <span className="text-sm font-medium text-slate-700">
            {pending ? 'Salvando…' : 'Revisão concluída'}
          </span>
        </label>
        
        <a 
          href={whatsappUrl(patient.whatsapp, `Olá, ${patient.full_name}! Vamos conversar sobre seu acompanhamento Invictus?`)} 
          target="_blank" 
          rel="noreferrer"
          className="ml-auto inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          Abrir WhatsApp
        </a>
      </div>

      {status === 'pendente' && (
        <p className="text-sm text-slate-500 mt-3">Aguardando o feedback do paciente.</p>
      )}
      {stale && (
        <p role="alert" className="text-sm text-red-600 mt-3">
          O feedback foi atualizado durante o carregamento. Atualize a página para revisar as respostas atuais.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600 mt-3">{error}</p>
      )}
    </div>
  )
}
