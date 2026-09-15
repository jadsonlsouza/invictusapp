'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { renewPlan } from '@/app/(app)/nutricionista/pacientes/actions'
import { fortalezaDate } from '@/lib/domain/plans'

export function RenewPlanForm({ patientId, previousPlanId }: { patientId: string; previousPlanId: string }) {
  const [message, setMessage] = useState('')
  const [pending, startTransition] = useTransition()
  const router = useRouter()
  return <form className="clinical-form" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    startTransition(async () => {
      try {
        await renewPlan({ patientId, previousPlanId, start: form.get('start'), months: Number(form.get('months')) })
        setMessage('Novo período salvo. O histórico anterior foi preservado.')
        router.refresh()
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível renovar.') }
    })
  }}><h2>Renovar ou ajustar plano</h2><label>Início<input name="start" type="date" defaultValue={fortalezaDate()} required /></label><label>Meses<input name="months" type="number" min={1} max={120} defaultValue={3} required /></label><p className="clinical-hint">Cada alteração cria um novo período no histórico.</p><button disabled={pending}>{pending ? 'Salvando…' : 'Salvar novo período'}</button><p role="status">{message}</p></form>
}
