'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { CheckCircle2, User } from 'lucide-react'
import { createPatient } from '@/app/(app)/nutricionista/pacientes/actions'
import { calculatePlanEnd, fortalezaDate } from '@/lib/domain/plans'

export function CreatePatientForm() {
  const [start, setStart] = useState(fortalezaDate())
  const [months, setMonths] = useState(3)
  const [message, setMessage] = useState('')
  const [patientId, setPatientId] = useState('')
  const [pending, startTransition] = useTransition()
  
  let end = ''
  try { 
    end = calculatePlanEnd(start, months).split('-').reverse().join('/') 
  } catch { 
    /* Invalid intermediate date. */ 
  }

  return (
    <form className="space-y-6" onSubmit={event => {
      event.preventDefault()
      const form = new FormData(event.currentTarget)
      startTransition(async () => {
        setMessage('')
        try {
          const result = await createPatient({ 
            name: form.get('name') as string, 
            email: form.get('email') as string, 
            whatsapp: form.get('whatsapp') as string, 
            start, 
            months 
          })
          setPatientId(result.patientId)
        } catch (error) { 
          setMessage(error instanceof Error ? error.message : 'Não foi possível cadastrar. Tente novamente.') 
        }
      })
    }}>
      {patientId ? (
        <div role="status" className="flex flex-col items-center justify-center py-10 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-6">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Paciente cadastrado</h2>
          <p className="text-slate-600 mb-8 max-w-sm">A conta está pronta. O primeiro acesso será pela anamnese.</p>
          <Link 
            className="inline-flex items-center justify-center w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-xl font-semibold transition-colors" 
            href={`/nutricionista/pacientes/${patientId}/plano`}
          >
            <User className="w-5 h-5 mr-2" />
            Ver plano
          </Link>
        </div>
      ) : (
        <>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Nome completo</label>
            <input 
              name="name" 
              autoComplete="name" 
              required 
              minLength={2} 
              maxLength={200} 
              className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-all"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">E-mail</label>
            <input 
              name="email" 
              type="email" 
              autoComplete="email" 
              required 
              className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-all"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">WhatsApp com DDD</label>
            <input 
              name="whatsapp" 
              type="tel" 
              autoComplete="tel" 
              inputMode="tel" 
              required 
              minLength={10} 
              className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-all"
            />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Início do plano</label>
              <input 
                type="date" 
                required 
                value={start} 
                onChange={event => setStart(event.target.value)} 
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Duração em meses</label>
              <input 
                type="number" 
                inputMode="numeric" 
                required 
                min={1} 
                max={120} 
                value={months || ''} 
                onChange={event => setMonths(Number(event.target.value))} 
                className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-all"
              />
            </div>
          </div>
          
          {end && (
            <p className="text-sm text-slate-500 bg-slate-50 p-3 rounded-lg">
              Término: {end} · calendário de Fortaleza
            </p>
          )}
          
          <p className="text-sm text-amber-800 bg-amber-50 p-4 rounded-xl border border-amber-200">
            O paciente receberá a senha inicial <strong>teaminvictus</strong>. Compartilhe as instruções de acesso diretamente com ele.
          </p>
          
          {message && (
            <p role="alert" className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
              {message}
            </p>
          )}
          
          <button 
            disabled={pending}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-semibold transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {pending ? 'Cadastrando…' : 'Cadastrar paciente'}
          </button>
        </>
      )}
    </form>
  )
}
