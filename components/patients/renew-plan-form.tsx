'use client'

import React, { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  CreditCard, 
  MessageSquare,
  ArrowRight,
  TrendingUp,
  PlusCircle
} from 'lucide-react'
import { renewPlan } from '@/app/(app)/nutricionista/pacientes/actions'
import { calculatePlanEnd, fortalezaDate, planStatus } from '@/lib/domain/plans'
import { displayDate } from '@/lib/insights/metrics'
import { whatsappUrl } from '@/lib/domain/feedback-cycle'

export type CurrentPlanData = {
  id: string
  start_date: string
  end_date: string
  duration_months: number
  billing_reference?: string | null
}

export function RenewPlanForm({ 
  patientId, 
  patientName,
  patientWhatsapp,
  previousPlanId,
  currentPlan
}: { 
  patientId: string
  patientName: string
  patientWhatsapp?: string
  previousPlanId: string
  currentPlan?: CurrentPlanData | null
}) {
  const today = fortalezaDate()
  const router = useRouter()

  // Calculate if current plan is active or expired
  const currentPlanInfo = currentPlan ? planStatus(currentPlan.end_date, today) : null

  // Default start date: if current plan is active, start the day after current end_date, else today
  const defaultStartDate = currentPlan && currentPlanInfo && currentPlanInfo.status !== 'expired'
    ? currentPlan.end_date
    : today

  const [start, setStart] = useState(defaultStartDate)
  const [months, setMonths] = useState(3)
  const [billingReference, setBillingReference] = useState('')
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [pending, startTransition] = useTransition()

  // Calculate new end date dynamically
  let newEndDateFormatted = ''
  try {
    const calculated = calculatePlanEnd(start, months)
    newEndDateFormatted = displayDate(calculated)
  } catch {
    newEndDateFormatted = 'Data inválida'
  }

  // Predefined quick duration options
  const quickDurations = [
    { label: '1 Mês', months: 1, tag: 'Mensal' },
    { label: '3 Meses', months: 3, tag: 'Trimestral (Recomendado)' },
    { label: '6 Meses', months: 6, tag: 'Semestral' },
    { label: '12 Meses', months: 12, tag: 'Anual' }
  ]

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)

    startTransition(async () => {
      try {
        await renewPlan({
          patientId,
          previousPlanId,
          start,
          months,
          billingReference: billingReference.trim() || undefined
        })
        setMessage({ 
          type: 'success', 
          text: `Plano renovado com sucesso! Novo período até ${newEndDateFormatted}.` 
        })
        router.refresh()
      } catch (error: any) {
        setMessage({ 
          type: 'error', 
          text: error instanceof Error ? error.message : 'Não foi possível renovar o plano.' 
        })
      }
    })
  }

  // Progress percentage of current plan
  let progressPercent = 0
  if (currentPlan) {
    const startTime = new Date(currentPlan.start_date).getTime()
    const endTime = new Date(currentPlan.end_date).getTime()
    const nowTime = new Date(today).getTime()
    const totalDuration = endTime - startTime
    if (totalDuration > 0) {
      progressPercent = Math.min(100, Math.max(0, Math.round(((nowTime - startTime) / totalDuration) * 100)))
    }
  }

  return (
    <div className="space-y-8">
      {/* 1. Status do Plano Atual */}
      {currentPlan && currentPlanInfo && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Status do Período Vigente
              </span>
              <h2 className="text-lg font-bold text-slate-900 mt-1">
                Plano de {currentPlan.duration_months} {currentPlan.duration_months === 1 ? 'mês' : 'meses'}
              </h2>
            </div>

            <span className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto ${
              currentPlanInfo.status === 'active'
                ? 'bg-emerald-100 text-emerald-800'
                : currentPlanInfo.status === 'expiring'
                ? 'bg-amber-100 text-amber-800'
                : 'bg-rose-100 text-rose-800'
            }`}>
              {currentPlanInfo.status === 'active'
                ? `Ativo · ${currentPlanInfo.daysRemaining} dias restantes`
                : currentPlanInfo.status === 'expiring'
                ? `Vence em breve · ${currentPlanInfo.daysRemaining} dias restantes`
                : `Vencido há ${Math.abs(currentPlanInfo.daysRemaining)} dias`}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-500 block mb-0.5">Início</span>
              <p className="font-bold text-slate-800">{displayDate(currentPlan.start_date)}</p>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-500 block mb-0.5">Término previsto</span>
              <p className="font-bold text-slate-800">{displayDate(currentPlan.end_date)}</p>
            </div>
            <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <span className="text-xs text-slate-500 block mb-0.5">Tempo decorrido</span>
              <p className="font-bold text-slate-800">{progressPercent}% do plano</p>
            </div>
          </div>

          {/* Barra de Progresso do Plano */}
          <div>
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all ${
                  currentPlanInfo.status === 'active' 
                    ? 'bg-emerald-500' 
                    : currentPlanInfo.status === 'expiring' 
                    ? 'bg-amber-500' 
                    : 'bg-rose-500'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* WhatsApp Reminder Shortcut */}
          {patientWhatsapp && (
            <div className="pt-2 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-500">
                Precisa conversar sobre a renovação?
              </span>
              <a
                href={whatsappUrl(
                  patientWhatsapp, 
                  `Olá, ${patientName}! Tudo bem? Seu plano de acompanhamento na Invictus vence em ${displayDate(currentPlan.end_date)}. Vamos organizar a renovação para você não perder nenhum dia de evolução?`
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 transition-colors"
              >
                <MessageSquare size={13} />
                Enviar lembrete pelo WhatsApp
              </a>
            </div>
          )}
        </div>
      )}

      {/* 2. Formulário de Adição de Tempo / Renovação */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">Adicionar Tempo ou Renovar Plano</h3>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Cada novo período é anexado ao histórico do paciente de forma contínua e sem perder dados.
          </p>
        </div>

        {/* Botões Rápidos de Duração */}
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
            Duração Contratada
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickDurations.map(d => (
              <button
                key={d.months}
                type="button"
                onClick={() => setMonths(d.months)}
                className={`p-3 rounded-xl text-left border text-sm transition-all cursor-pointer ${
                  months === d.months
                    ? 'border-blue-600 bg-blue-50/70 text-blue-900 ring-2 ring-blue-500 font-bold'
                    : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-medium'
                }`}
              >
                <p className="font-bold">{d.label}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{d.tag}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Datas e Duração Manual */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Calendar size={13} className="text-blue-600" /> Início do Novo Período
            </label>
            <input 
              type="date" 
              required 
              value={start} 
              onChange={e => setStart(e.target.value)} 
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
            />
            {currentPlan && (
              <button
                type="button"
                onClick={() => setStart(currentPlan.end_date)}
                className="text-[11px] text-blue-600 hover:underline mt-1 font-semibold block"
              >
                Definir como o dia seguinte ao término atual ({displayDate(currentPlan.end_date)})
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Clock size={13} className="text-blue-600" /> Duração em Meses
            </label>
            <input 
              type="number" 
              required 
              min={1} 
              max={120} 
              value={months} 
              onChange={e => setMonths(Number(e.target.value))} 
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <CreditCard size={13} className="text-slate-400" /> Referência ou Forma de Pagamento (Opcional)
            </label>
            <input 
              type="text" 
              value={billingReference} 
              onChange={e => setBillingReference(e.target.value)} 
              placeholder="Ex: PIX Trimestral R$ 450, Cartão 3x, etc."
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-medium text-slate-800 focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none transition-all"
            />
          </div>
        </div>

        {/* Pré-visualização do Término */}
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-blue-900">
            <Sparkles className="w-5 h-5 text-blue-600 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Novo Término Previsto</p>
              <p className="text-base font-extrabold text-blue-950">{newEndDateFormatted}</p>
            </div>
          </div>
          <span className="text-xs font-bold text-blue-700 bg-white px-3 py-1 rounded-full border border-blue-200">
            +{months} {months === 1 ? 'mês' : 'meses'}
          </span>
        </div>

        {/* Mensagem de Feedback */}
        {message && (
          <div className={`p-4 rounded-xl flex items-center gap-2 text-sm font-medium ${
            message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}>
            {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            {message.text}
          </div>
        )}

        {/* Botão de Envio */}
        <div>
          <button
            type="submit"
            disabled={pending}
            className="w-full sm:w-auto px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
          >
            {pending ? 'Salvando novo período…' : 'Salvar Novo Período e Prorrogar Plano'}
          </button>
        </div>
      </form>
    </div>
  )
}
