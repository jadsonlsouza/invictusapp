'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Calendar as CalendarIcon,
  ShieldCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Flame,
  Utensils,
  Dumbbell,
  Heart,
  Droplet,
  Moon,
  Eye,
  Edit3,
} from 'lucide-react'
import clsx from 'clsx'

interface LogItem {
  id: string
  date: string
  finalized_at: string | null
  daily_score: number | null
  daily_xp: number
  is_invictus_day: boolean
  meals_count?: number
  workout_status?: string | null
  cardio_performed?: boolean
  cardio_minutes?: number | null
  water_amount?: number
  sleep_minutes?: number | null
}

interface HistoricoViewProps {
  logs: LogItem[]
  goals: any
  todayStr?: string
}

export function HistoricoView({ logs, goals, todayStr = new Date().toISOString().slice(0, 10) }: HistoricoViewProps) {
  const [filter, setFilter] = useState<'all' | 'invictus' | 'workout' | 'cardio' | 'water' | 'sleep'>('all')
  const [selectedDay, setSelectedDay] = useState<{ date: string; log?: LogItem | null } | null>(null)

  // Mês atual para navegação do calendário heatmap
  const [currentMonthDate, setCurrentMonthDate] = useState(new Date())

  const year = currentMonthDate.getFullYear()
  const month = currentMonthDate.getMonth()

  // Dias do mês
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const daysInMonth = lastDay.getDate()
  const startingDayOfWeek = firstDay.getDay() // 0 = Domingo, 1 = Segunda, etc.

  // Logs mapeados por data YYYY-MM-DD
  const logsByDate = new Map<string, LogItem>()
  for (const log of logs) {
    logsByDate.set(log.date, log)
  }

  // Filtragem da lista
  const filteredLogs = logs.filter((log) => {
    if (filter === 'invictus') return log.is_invictus_day
    if (filter === 'workout') return log.workout_status === 'yes'
    if (filter === 'cardio') return log.cardio_performed
    if (filter === 'water') return (log.water_amount || 0) >= (goals?.water_daily_target_ml || 3000)
    if (filter === 'sleep') return (log.sleep_minutes || 0) >= (goals?.sleep_ideal_minutes || 480)
    return true
  })

  const handlePrevMonth = () => {
    setCurrentMonthDate(new Date(year, month - 1, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonthDate(new Date(year, month + 1, 1))
  }

  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(currentMonthDate)

  // Cor de intensidade conforme o score
  const getScoreColor = (score: number | null, isInvictus: boolean) => {
    if (score === null) return 'bg-slate-900 border-slate-800 text-slate-600'
    if (isInvictus || score >= 80) return 'bg-amber-500/30 border-amber-500/60 text-amber-300 font-bold'
    if (score >= 50) return 'bg-blue-600/30 border-blue-500/50 text-blue-300'
    return 'bg-rose-950/40 border-rose-800/40 text-rose-300'
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
            <CalendarIcon size={14} />
            <span>Linha do Tempo</span>
          </div>
          <h1 className="text-3xl font-black text-white">Histórico Diário</h1>
          <p className="text-sm text-slate-400 mt-1">
            Consulte seus registros, clique em qualquer dia para alterar dados e visualize seus Dias Invictus.
          </p>
        </div>

        {/* Filtros rápidos */}
        <div className="flex flex-wrap gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800">
          {[
            { key: 'all', label: 'Todos' },
            { key: 'invictus', label: '⚔️ Invictus' },
            { key: 'workout', label: 'Treino' },
            { key: 'cardio', label: 'Cardio' },
            { key: 'water', label: 'Água' },
            { key: 'sleep', label: 'Sono' },
          ].map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key as any)}
              className={clsx(
                'px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer',
                filter === f.key
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* HEATMAP / CALENDÁRIO MENSAL */}
      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-md">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
          <h2 className="font-bold text-white text-base capitalize">{monthName}</h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Mês anterior"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Próximo mês"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        {/* Grid do Calendário */}
        <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => (
            <span key={day} className="text-slate-500 font-bold py-1">
              {day}
            </span>
          ))}

          {/* Espaços vazios no início */}
          {Array.from({ length: startingDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="h-14 rounded-xl border border-transparent" />
          ))}

          {/* Dias do mês */}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1
            const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`
            const log = logsByDate.get(dayStr)
            const isInvictus = !!log?.is_invictus_day
            const isToday = dayStr === todayStr
            const isFuture = dayStr > todayStr

            return (
              <button
                key={dayStr}
                type="button"
                disabled={isFuture}
                onClick={() => !isFuture && setSelectedDay({ date: dayStr, log })}
                className={clsx(
                  'h-14 rounded-xl p-1.5 flex flex-col justify-between items-center border transition-all relative',
                  isToday && 'ring-2 ring-amber-400 ring-offset-2 ring-offset-slate-900 z-10',
                  isFuture
                    ? 'bg-slate-950/20 border-slate-900/50 text-slate-700 cursor-not-allowed'
                    : log
                      ? `${getScoreColor(log.daily_score, isInvictus)} cursor-pointer hover:scale-105 hover:border-amber-400`
                      : 'bg-slate-950/40 border-slate-800/40 text-slate-500 hover:border-amber-500/40 hover:text-slate-300 cursor-pointer'
                )}
                title={isToday ? 'Hoje' : `Dia ${dayNum}`}
              >
                <div className="w-full flex items-center justify-between">
                  <span className={clsx('text-[11px] font-bold', isToday ? 'text-amber-400 font-black' : '')}>
                    {dayNum}
                  </span>
                  {isToday && (
                    <span className="text-[8px] uppercase font-black tracking-wider text-amber-400 bg-amber-950/80 px-1 rounded">
                      Hoje
                    </span>
                  )}
                </div>
                {isInvictus ? (
                  <span className="text-[10px] font-black text-amber-400">⚔️</span>
                ) : log?.daily_score !== null && log?.daily_score !== undefined ? (
                  <span className="text-[10px] font-bold">{log.daily_score}</span>
                ) : !isFuture ? (
                  <span className="text-[9px] text-slate-600">+</span>
                ) : null}
              </button>
            )
          })}
        </div>

        {/* Legenda */}
        <div className="flex flex-wrap items-center gap-4 mt-5 pt-4 border-t border-slate-800 text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-500/40 border border-amber-500" />
            <span>⚔️ Dia Invictus (Score ≥80)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-blue-600/30 border border-blue-500" />
            <span>Consistente (50-79)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-rose-950/40 border border-rose-800" />
            <span>Abaixo (&lt;50)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-slate-950 border border-slate-800" />
            <span>Sem registro (clique para registrar)</span>
          </div>
        </div>
      </section>

      {/* LISTA CRONOLÓGICA */}
      <section className="space-y-3">
        <h2 className="font-bold text-white text-base">Registros Cadastrados</h2>

        {filteredLogs.length === 0 ? (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center">
            <p className="text-slate-400 text-sm">Nenhum registro encontrado para o filtro selecionado.</p>
          </div>
        ) : (
          filteredLogs.map((log) => {
            const [y, m, d] = log.date.split('-')
            const dateDisplay = `${d}/${m}/${y}`
            return (
              <div
                key={log.id}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={clsx(
                      'w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm shrink-0 border',
                      log.is_invictus_day
                        ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    )}
                  >
                    {log.is_invictus_day ? '⚔️' : log.daily_score ?? '-'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-sm">{dateDisplay}</span>
                      {log.is_invictus_day && (
                        <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-1.5 py-0.2 rounded">
                          Dia Invictus
                        </span>
                      )}
                      {log.finalized_at ? (
                        <span className="text-[10px] font-medium text-emerald-400 flex items-center gap-0.5">
                          <CheckCircle2 size={10} /> Finalizado
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Em aberto</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                      <span>+{log.daily_xp} XP</span>
                      {log.workout_status === 'yes' && <span>• Treino ✓</span>}
                      {log.cardio_performed && <span>• Cardio ({log.cardio_minutes}m)</span>}
                      {log.water_amount ? <span>• {log.water_amount} ml água</span> : null}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/paciente?date=${log.date}`}
                    className="p-2 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 hover:border-amber-500/50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                    title="Alterar informações deste dia"
                  >
                    <Edit3 size={14} />
                    <span>Alterar</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setSelectedDay({ date: log.date, log })}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Eye size={14} />
                    <span>Detalhes</span>
                  </button>
                </div>
              </div>
            )
          })
        )}
      </section>

      {/* MODAL DETALHAMENTO DO DIA */}
      {selectedDay && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div>
                <span className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                  Detalhamento do Dia
                </span>
                <h3 className="font-bold text-white text-base">
                  {selectedDay.date.split('-').reverse().join('/')}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xl font-black text-amber-400">
                  {selectedDay.log?.daily_score ?? '-'}
                </span>
                <span className="text-xs text-slate-500 font-bold">/100</span>
              </div>
            </div>

            {selectedDay.log ? (
              <div className="space-y-2.5 text-xs text-slate-300">
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between">
                  <span>XP Concedido:</span>
                  <span className="font-bold text-amber-400">+{selectedDay.log.daily_xp} XP</span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between">
                  <span>Dia Invictus:</span>
                  <span className="font-bold text-white">{selectedDay.log.is_invictus_day ? 'Sim ⚔️' : 'Não'}</span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between">
                  <span>Status de Treino:</span>
                  <span className="font-bold text-white">
                    {selectedDay.log.workout_status === 'yes' ? 'Treinou' : selectedDay.log.workout_status === 'off' ? 'Descanso (Off)' : 'Não treinou'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between">
                  <span>Cardio Realizado:</span>
                  <span className="font-bold text-white">
                    {selectedDay.log.cardio_performed ? `Sim (${selectedDay.log.cardio_minutes || 0} min)` : 'Não'}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex justify-between">
                  <span>Água Registrada:</span>
                  <span className="font-bold text-blue-400">{selectedDay.log.water_amount || 0} ml</span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-center text-xs text-slate-400">
                Nenhum registro lançado para este dia ainda.
              </div>
            )}

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="py-2.5 px-4 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Fechar
              </button>

              <Link
                href={`/paciente?date=${selectedDay.date}`}
                className="py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-amber-500/20"
              >
                <Edit3 size={14} />
                <span>{selectedDay.log ? 'Alterar Informações deste Dia' : 'Preencher Registro deste Dia'}</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
