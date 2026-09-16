'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { approveAccessRequest, rejectAccessRequest } from '@/app/(app)/nutricionista/solicitacoes/actions'

export type AccessRequest = {
  id: string
  fullName: string
  email: string
  whatsapp: string
  goal: string
  createdAt: string
}

export function AccessRequestQueue({ requests }: { requests: AccessRequest[] }) {
  const router = useRouter()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function review(requestId: string, decision: 'approve' | 'reject') {
    setPendingId(requestId)
    setMessage(null)
    startTransition(async () => {
      try {
        if (decision === 'approve') {
          const { patientId } = await approveAccessRequest(requestId)
          router.push(`/nutricionista/pacientes/${patientId}`)
          router.refresh()
          return
        }
        await rejectAccessRequest(requestId)
        setMessage('Solicitação recusada. O acesso pessoal da pessoa continua disponível.')
        router.refresh()
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Não foi possível atualizar esta solicitação.')
      } finally {
        setPendingId(null)
      }
    })
  }

  if (!requests.length) {
    return <p className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">Nenhuma solicitação pendente no momento.</p>
  }

  return (
    <div className="space-y-4">
      {message && <p role="status" className="rounded-xl bg-blue-50 border border-blue-100 p-4 text-sm text-blue-800">{message}</p>}
      {requests.map(request => {
        const busy = isPending && pendingId === request.id
        return (
          <article key={request.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-bold tracking-wider text-blue-600 uppercase">Solicitação de acesso</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{request.fullName}</h2>
                <p className="mt-1 text-sm text-slate-500">{request.email} · {request.whatsapp}</p>
                {request.goal && <p className="mt-4 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"><span className="font-bold">Objetivo:</span> {request.goal}</p>}
                <p className="mt-3 text-xs text-slate-400">Cadastro em {new Date(request.createdAt).toLocaleDateString('pt-BR')}</p>
              </div>
              <div className="flex flex-wrap gap-2 sm:justify-end">
                <button type="button" disabled={busy} onClick={() => review(request.id, 'approve')} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-700 disabled:opacity-60">
                  {busy ? 'Atualizando...' : 'Aprovar acesso'}
                </button>
                <button type="button" disabled={busy} onClick={() => review(request.id, 'reject')} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60">
                  Recusar
                </button>
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}
