'use client'

import React, { useState } from 'react'
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Scale, 
  Droplets, 
  Activity, 
  Smile, 
  Moon, 
  Pill, 
  UtensilsCrossed, 
  FileText,
  Camera,
  Info
} from 'lucide-react'
import { displayDate } from '@/lib/insights/metrics'
import { fortalezaDate } from '@/lib/domain/plans'

export type CalendarFeedbackItem = {
  id: string
  cycle_key: string
  submitted_at: string
  data: Record<string, any>
  media?: { kind: string; url: string }[]
}

const mediaKindLabels: Record<string, string> = {
  front: 'Frente',
  side: 'Lado',
  back: 'Costas',
  diary: 'Diário Alimentar'
}

export function PatientFeedbackCalendar({
  feedbacks,
  today = fortalezaDate()
}: {
  feedbacks: CalendarFeedbackItem[]
  today?: string
}) {
  // If there are feedbacks, default to the month of the latest feedback, otherwise today's month
  const initialMonth = feedbacks.length > 0 
    ? fortalezaDate(new Date(feedbacks[feedbacks.length - 1].submitted_at)).slice(0, 7)
    : today.slice(0, 7)

  const [month, setMonth] = useState(initialMonth)
  const [selectedDate, setSelectedDate] = useState<string | null>(() => {
    return feedbacks.length > 0 ? fortalezaDate(new Date(feedbacks[feedbacks.length - 1].submitted_at)) : null
  })

  const firstDay = new Date(`${month}-01T12:00:00Z`)
  const totalDays = new Date(Date.UTC(firstDay.getUTCFullYear(), firstDay.getUTCMonth() + 1, 0)).getUTCDate()
  const startDayOfWeek = firstDay.getUTCDay() // 0 = Dom, 1 = Seg...

  const moveMonth = (offset: number) => {
    const nextDate = new Date(firstDay)
    nextDate.setUTCMonth(nextDate.getUTCMonth() + offset)
    setMonth(nextDate.toISOString().slice(0, 7))
  }

  // Find feedback for selected date
  const selectedFeedbacks = selectedDate 
    ? feedbacks.filter(item => fortalezaDate(new Date(item.submitted_at)) === selectedDate)
    : []

  const monthLabel = firstDay.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Fortaleza' })

  return (
    <div id="registros" className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-800">Histórico de Feedbacks</h3>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Selecione um dia com feedback registrado para recuperar as respostas completas e fotos daquele dia.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-xl border border-slate-200">
          <button
            type="button"
            onClick={() => moveMonth(-1)}
            aria-label="Mês anterior"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="text-sm font-bold text-slate-800 capitalize px-2 min-w-[130px] text-center">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={() => moveMonth(1)}
            aria-label="Próximo mês"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Lado Esquerdo: Calendário */}
        <div className="lg:col-span-5 bg-slate-50 p-5 rounded-2xl border border-slate-200">
          {/* Cabeçalho dias da semana */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-400 mb-2">
            {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => (
              <span key={d} className="py-1">{d}</span>
            ))}
          </div>

          {/* Grid de Dias */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {/* Espaços vazios no início */}
            {Array.from({ length: startDayOfWeek }, (_, i) => (
              <div key={`empty-${i}`} className="h-10" />
            ))}

            {/* Dias do mês */}
            {Array.from({ length: totalDays }, (_, i) => {
              const dayNum = i + 1
              const dateStr = `${month}-${String(dayNum).padStart(2, '0')}`
              const dayFeedbacks = feedbacks.filter(f => fortalezaDate(new Date(f.submitted_at)) === dateStr)
              const hasFeedback = dayFeedbacks.length > 0
              const isSelected = selectedDate === dateStr
              const isToday = dateStr === today

              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => {
                    if (hasFeedback) setSelectedDate(dateStr)
                  }}
                  disabled={!hasFeedback}
                  title={hasFeedback ? `${displayDate(dateStr)}: ${dayFeedbacks.length} feedback(s)` : displayDate(dateStr)}
                  className={`relative h-10 w-full rounded-xl text-sm font-semibold flex items-center justify-center transition-all ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-200 scale-105 z-10'
                      : hasFeedback
                      ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-400 hover:bg-emerald-100 hover:scale-105 cursor-pointer font-bold'
                      : isToday
                      ? 'text-slate-900 border border-slate-300 bg-white cursor-default'
                      : 'text-slate-400 hover:bg-transparent cursor-default opacity-60'
                  }`}
                >
                  {dayNum}
                  {hasFeedback && !isSelected && (
                    <span className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-emerald-600" />
                  )}
                </button>
              )
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-emerald-50 border-2 border-emerald-400" />
              <span>Feedback enviado</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-md bg-blue-600" />
              <span>Selecionado</span>
            </div>
          </div>
        </div>

        {/* Lado Direito: Detalhes do Feedback Recuperado */}
        <div className="lg:col-span-7">
          {selectedFeedbacks.length > 0 ? (
            <div className="space-y-6">
              {selectedFeedbacks.map((item, index) => {
                const data = item.data || {}
                const submittedDateFormatted = new Date(item.submitted_at).toLocaleString('pt-BR', {
                  timeZone: 'America/Fortaleza',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })

                return (
                  <div key={item.id || index} className="bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <span className="text-xs font-bold text-blue-600 uppercase tracking-wider bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
                          {item.cycle_key || 'Ciclo'}
                        </span>
                        <h4 className="text-lg font-bold text-slate-900 mt-2">
                          Feedback de {displayDate(selectedDate!)}
                        </h4>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock size={12} /> Enviado às {submittedDateFormatted}
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">Adesão relatada:</span>
                        <span className={`text-xl font-black ${
                          (data.adherence ?? 100) >= 90 ? 'text-emerald-600' : (data.adherence ?? 100) >= 75 ? 'text-amber-600' : 'text-rose-600'
                        }`}>
                          {data.adherence ?? 100}%
                        </span>
                      </div>
                    </div>

                    {/* Resumo de Métricas em Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <span className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Scale size={13} className="text-blue-500" /> Peso
                        </span>
                        <p className="text-base font-bold text-slate-800">
                          {data.fastingWeight ? `${data.fastingWeight} kg` : '-'}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <span className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Moon size={13} className="text-indigo-500" /> Sono
                        </span>
                        <p className="text-base font-bold text-slate-800">
                          {data.sleepHours ? `${data.sleepHours}h` : '-'} 
                          <span className="text-xs font-normal text-slate-500 ml-1">({data.sleepQuality ?? '-'}/10)</span>
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <span className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Droplets size={13} className="text-cyan-500" /> Água
                        </span>
                        <p className="text-base font-bold text-slate-800">
                          {data.waterLiters ? `${data.waterLiters} L` : '-'}
                        </p>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200">
                        <span className="text-xs text-slate-500 flex items-center gap-1 mb-1">
                          <Activity size={13} className="text-orange-500" /> Treino
                        </span>
                        <p className="text-base font-bold text-slate-800">
                          {data.trainingPerformance ? `${data.trainingPerformance}/10` : '-'}
                        </p>
                      </div>
                    </div>

                    {/* Detalhes Fisiológicos */}
                    <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 text-sm">
                      {data.adherence < 100 && data.adherenceReason && (
                        <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                          <span className="font-semibold text-amber-900 block text-xs uppercase mb-1">
                            Motivo da adesão abaixo de 100%:
                          </span>
                          <p className="text-amber-800 text-sm">{data.adherenceReason}</p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-slate-700">
                        <div>
                          <span className="text-xs text-slate-500 block">Intestino:</span>
                          <span className="font-medium">{data.bowelFrequency || 'Não relatado'}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Apetite geral (0-10):</span>
                          <span className="font-medium">{data.appetite ? `${data.appetite}/10` : '-'}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Refeição com mais fome:</span>
                          <span className="font-medium text-rose-600">{data.mostHungryMeal || '-'}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Refeição com menos fome:</span>
                          <span className="font-medium text-emerald-600">{data.leastHungryMeal || '-'}</span>
                        </div>
                        <div>
                          <span className="text-xs text-slate-500 block">Cardio semanal:</span>
                          <span className="font-medium">
                            {data.cardioDays ? `${data.cardioDays} dias (${data.cardioMinutes || 0} min/sessão)` : 'Nenhum'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Alertas e Observações Clínicas */}
                    {(data.newMedication || data.needsAdjustment || data.notes) && (
                      <div className="space-y-2">
                        {data.newMedication && (
                          <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2 text-sm text-blue-900">
                            <Pill className="text-blue-600 shrink-0 mt-0.5" size={16} />
                            <div>
                              <strong className="block text-xs uppercase tracking-wider">Nova medicação relatada:</strong>
                              <p>{data.medicationDetails || 'Sim, não especificado.'}</p>
                            </div>
                          </div>
                        )}

                        {data.needsAdjustment && (
                          <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl flex items-start gap-2 text-sm text-orange-900">
                            <UtensilsCrossed className="text-orange-600 shrink-0 mt-0.5" size={16} />
                            <div>
                              <strong className="block text-xs uppercase tracking-wider">Solicitação de ajuste:</strong>
                              <p>{data.adjustmentDetails || 'Sim, não especificado.'}</p>
                            </div>
                          </div>
                        )}

                        {data.notes && (
                          <div className="p-4 bg-white border border-slate-200 rounded-xl text-sm">
                            <strong className="block text-xs text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                              <FileText size={14} /> Relato livre do paciente:
                            </strong>
                            <p className="text-slate-800 italic bg-slate-50 p-3 rounded-lg border-l-4 border-slate-300">
                              "{data.notes}"
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Fotos enviadas naquele dia */}
                    {item.media && item.media.length > 0 && (
                      <div>
                        <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1">
                          <Camera size={14} /> Fotos anexadas neste feedback ({item.media.length})
                        </h5>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {item.media.map((file, mIdx) => (
                            <div key={mIdx} className="relative aspect-[3/4] bg-slate-200 rounded-xl overflow-hidden group border border-slate-200 shadow-2xs">
                              <img
                                src={file.url}
                                alt={mediaKindLabels[file.kind] || file.kind}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <span className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded">
                                {mediaKindLabels[file.kind] || file.kind}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-12 text-center text-slate-500 flex flex-col items-center justify-center h-full min-h-[300px]">
              <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center shadow-xs border border-slate-200 mb-3 text-blue-600">
                <Info size={24} />
              </div>
              <h4 className="font-bold text-slate-800 mb-1">Nenhum dia selecionado</h4>
              <p className="text-sm max-w-sm">
                Clique em uma data destacada no calendário para visualizar os dados completos e fotos enviadas pelo paciente.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
