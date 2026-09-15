'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { createPatient } from '@/app/(app)/nutricionista/pacientes/actions'
import { calculatePlanEnd, fortalezaDate } from '@/lib/domain/plans'

export function CreatePatientForm() {
  const [start, setStart] = useState(fortalezaDate())
  const [months, setMonths] = useState(3)
  const [message, setMessage] = useState('')
  const [patientId, setPatientId] = useState('')
  const [pending, startTransition] = useTransition()
  let end = ''
  try { end = calculatePlanEnd(start, months).split('-').reverse().join('/') } catch { /* Invalid intermediate date. */ }
  return <form className="clinical-form" onSubmit={event => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    startTransition(async () => {
      setMessage('')
      try {
        const result = await createPatient({ name: form.get('name'), email: form.get('email'), whatsapp: form.get('whatsapp'), start, months })
        setPatientId(result.patientId)
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível cadastrar. Tente novamente.') }
    })
  }}>
    {patientId ? <div role="status"><h2>Paciente cadastrado</h2><p>A conta está pronta. O primeiro acesso será pela anamnese.</p><Link className="login-link" href={`/nutricionista/pacientes/${patientId}/plano`}>Ver plano</Link></div> : <>
      <label>Nome completo<input name="name" autoComplete="name" required minLength={2} maxLength={200} /></label>
      <label>E-mail<input name="email" type="email" autoComplete="email" required /></label>
      <label>WhatsApp com DDD<input name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" required minLength={10} /></label>
      <div className="clinical-grid"><label>Início do plano<input type="date" required value={start} onChange={event => setStart(event.target.value)} /></label><label>Duração em meses<input type="number" inputMode="numeric" required min={1} max={120} value={months || ''} onChange={event => setMonths(Number(event.target.value))} /></label></div>
      {end && <p className="clinical-hint">Término: {end} · calendário de Fortaleza</p>}
      <p className="clinical-hint">O paciente receberá a senha inicial <strong>teaminvictus</strong>. Compartilhe as instruções de acesso diretamente com ele.</p>
      <p role="alert">{message}</p><button disabled={pending}>{pending ? 'Cadastrando…' : 'Cadastrar paciente'}</button>
    </>}
  </form>
}
