'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import {
  Flame,
  Droplet,
  Dumbbell,
  Heart,
  Moon,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Plus,
  RotateCcw,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Calendar,
  ShieldCheck,
  Target,
  Edit3,
} from 'lucide-react'
import clsx from 'clsx'
import {
  quickAddWaterAction,
  undoLastWaterAction,
  saveDailyPillarsAction,
  finalizeDayAction,
  reopenDayAction,
} from '@/app/(app)/paciente/diario/actions'

interface MealItem {
  id: string
  name: string
  status: 'yes' | 'partial' | 'no' | 'free_meal' | 'not_applicable' | null
  notes?: string
}

interface HojeDashboardProps {
  dateStr: string
  todayStr?: string
  isViewingPastOrFuture?: boolean
  prevDateStr?: string
  nextDateStr?: string | null
  formattedDate: string
  weekNumber: number
  hasGoals: boolean
  goals: any
  dailyLog: any
  initialMeals: MealItem[]
  initialWorkout: any
  workoutPlanned: boolean
  workoutRestPlanned: boolean
  initialCardio: any
  cardioPlanned: boolean
  cardioPlannedDuration: number
  waterConsumedMl: number
  initialSleep: any
  scoreDetails: any
  isFinalized: boolean
}

const MUSCLE_GROUPS = [
  'Peito', 'Costas', 'Ombro', 'Bíceps', 'Tríceps',
  'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha', 'Abdômen', 'Full body', 'Outro'
]

const CARDIO_TYPES = [
  'Corrida', 'Caminhada', 'Bike', 'Natação', 'Dança', 'Surf', 'Luta', 'Outro'
]

export function HojeDashboard({
  dateStr,
  todayStr,
  isViewingPastOrFuture = false,
  prevDateStr,
  nextDateStr,
  formattedDate,
  weekNumber,
  hasGoals,
  goals,
  dailyLog,
  initialMeals,
  initialWorkout,
  workoutPlanned,
  workoutRestPlanned,
  initialCardio,
  cardioPlanned,
  cardioPlannedDuration,
  waterConsumedMl,
  initialSleep,
  scoreDetails,
  isFinalized: initialFinalized,
}: HojeDashboardProps) {
  const [isPending, startTransition] = useTransition()
  const [isFinalized, setIsFinalized] = useState(initialFinalized)
  const [showFinalizeModal, setShowFinalizeModal] = useState(false)
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null)

  // Estados dos Pilares
  const [meals, setMeals] = useState<MealItem[]>(initialMeals)
  const [workout, setWorkout] = useState({
    status: initialWorkout?.status || (workoutRestPlanned ? 'off' : 'yes'),
    duration_minutes: initialWorkout?.duration_minutes || 60,
    intensity: initialWorkout?.intensity || 'moderate',
    muscle_groups: (initialWorkout?.muscle_groups as string[]) || [],
    notes: initialWorkout?.notes || '',
  })
  const [cardio, setCardio] = useState({
    performed: !!initialCardio?.performed,
    duration_minutes: initialCardio?.duration_minutes || (cardioPlannedDuration || 30),
    activity_type: initialCardio?.activity_type || 'Corrida',
    intensity: initialCardio?.intensity || 'moderate',
    notes: initialCardio?.notes || '',
  })
  const [sleep, setSleep] = useState({
    sleep_minutes: initialSleep?.sleep_minutes || 480,
    sleep_score: initialSleep?.sleep_score || 85,
    notes: initialSleep?.notes || '',
  })

  // Água
  const waterTarget = goals?.water_daily_target_ml || 3000
  const waterPercent = Math.round((waterConsumedMl / waterTarget) * 100)

  // Salvar pilares
  const handleSavePillars = (updatedMeals = meals, updatedWorkout = workout, updatedCardio = cardio, updatedSleep = sleep) => {
    startTransition(async () => {
      try {
        await saveDailyPillarsAction(dateStr, {
          meals: updatedMeals.map(m => ({ meal_definition_id: m.id, status: m.status || 'not_applicable', notes: m.notes })),
          workout: updatedWorkout,
          cardio: updatedCardio,
          sleep: updatedSleep,
        })
        setFeedbackMessage('Salvo automaticamente')
        setTimeout(() => setFeedbackMessage(null), 2500)
      } catch (err: any) {
        setFeedbackMessage('Erro ao salvar')
      }
    })
  }

  // Ações de refeições
  const handleMealStatusChange = (mealId: string, status: any) => {
    const updated = meals.map(m => m.id === mealId ? { ...m, status } : m)
    setMeals(updated)
    handleSavePillars(updated)
  }

  // Ações de água
  const handleQuickWater = (amount: number) => {
    startTransition(async () => {
      await quickAddWaterAction(dateStr, amount)
    })
  }

  const handleUndoWater = () => {
    startTransition(async () => {
      await undoLastWaterAction(dateStr)
    })
  }

  // Toggle grupo muscular
  const toggleMuscleGroup = (group: string) => {
    const current = workout.muscle_groups
    const updatedGroups = current.includes(group)
      ? current.filter(g => g !== group)
      : [...current, group]
    const updated = { ...workout, muscle_groups: updatedGroups }
    setWorkout(updated)
    handleSavePillars(meals, updated)
  }

  // Finalizar dia
  const handleFinalizeDay = () => {
    startTransition(async () => {
      const res = await finalizeDayAction(dateStr)
      if (res.success) {
        setIsFinalized(true)
        setShowFinalizeModal(false)
        setFeedbackMessage(res.isInvictus ? '⚔️ Dia Invictus Conquistado!' : 'Dia Finalizado com Sucesso!')
      }
    })
  }

  // Reabrir dia
  const handleReopenDay = () => {
    startTransition(async () => {
      await reopenDayAction(dateStr)
      setIsFinalized(false)
      setFeedbackMessage('Dia reaberto para edição.')
    })
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-6">
      {/* ONBOARDING BANNER IF GOALS MISSING */}
      {!hasGoals && (
        <div className="bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-slate-900 border border-amber-500/30 p-5 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              <Target size={22} />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">Configure suas Metas Iniciais</h3>
              <p className="text-xs text-slate-300">
                Para calcular sua aderência e começar a pontuar XP, cadastre suas refeições, treinos e água.
              </p>
            </div>
          </div>
          <Link
            href="/paciente/metas"
            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:bg-amber-400 transition-colors shadow-md shadow-amber-500/20 shrink-0"
          >
            Configurar Metas Agora &rarr;
          </Link>
        </div>
      )}

      {/* BANNER DE EDIÇÃO RETROATIVA */}
      {isViewingPastOrFuture && (
        <div className="bg-amber-500/15 border border-amber-500/40 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold shrink-0">
              <Edit3 size={20} />
            </div>
            <div>
              <p className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">Edição Retroativa de Registro</p>
              <p className="text-xs sm:text-sm text-slate-200">
                Você está alterando as informações do dia <strong className="text-white font-bold">{dateStr.split('-').reverse().join('/')}</strong>.
              </p>
            </div>
          </div>
          <Link
            href="/paciente"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all shadow-sm shrink-0"
          >
            <span>Voltar para Hoje</span>
            <ChevronRight size={14} />
          </Link>
        </div>
      )}

      {/* HEADER DA TELA HOJE */}
      <header className="bg-slate-900/80 border border-slate-800 p-6 rounded-3xl backdrop-blur-md shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
              <span>Semana {weekNumber}</span>
              <span>•</span>
              <span>{isFinalized ? 'Dia Finalizado' : 'Em Andamento'}</span>
            </div>
            <div className="flex items-center gap-2">
              {prevDateStr && (
                <Link
                  href={`/paciente?date=${prevDateStr}`}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                  title="Dia anterior"
                >
                  <ChevronLeft size={20} />
                </Link>
              )}
              <h1 className="text-2xl md:text-3xl font-black text-white capitalize">{formattedDate}</h1>
              {nextDateStr !== undefined && (
                nextDateStr ? (
                  <Link
                    href={nextDateStr === todayStr ? '/paciente' : `/paciente?date=${nextDateStr}`}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
                    title="Próximo dia"
                  >
                    <ChevronRight size={20} />
                  </Link>
                ) : (
                  <span className="p-1.5 text-slate-700 cursor-not-allowed" title="Hoje é o dia mais recente">
                    <ChevronRight size={20} />
                  </span>
                )
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            {feedbackMessage && (
              <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-xl animate-fade-in">
                {feedbackMessage}
              </span>
            )}
            {isFinalized ? (
              <div className="flex items-center gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-2 rounded-xl">
                  <CheckCircle2 size={16} />
                  <span>Concluído</span>
                </span>
                <button
                  type="button"
                  onClick={handleReopenDay}
                  disabled={isPending}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl transition-colors cursor-pointer"
                  title="Editar registros do dia"
                >
                  <Edit3 size={14} />
                  <span>Reabrir</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowFinalizeModal(true)}
                disabled={isPending}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-sm transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                <Sparkles size={16} />
                <span>Finalizar Dia</span>
              </button>
            )}
          </div>
        </div>

        {/* SCORE DO DIA & STATUS INVICTUS */}
        <div className="mt-6 pt-5 border-t border-slate-800/80 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">Score do Dia</span>
            <div className="flex items-baseline gap-1">
              <span className="text-2xl font-black text-amber-400">{scoreDetails.totalScore}</span>
              <span className="text-xs text-slate-500 font-bold">/100</span>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">Dia Invictus</span>
            <div className="flex items-center gap-1.5 mt-1">
              {scoreDetails.totalScore >= 80 ? (
                <span className="text-xs font-bold text-amber-400 flex items-center gap-1">
                  ⚔️ Invictus (Meta ≥80)
                </span>
              ) : (
                <span className="text-xs text-slate-500 font-medium">
                  {80 - scoreDetails.totalScore} pts restantes
                </span>
              )}
            </div>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">Aderência Alimentar</span>
            <span className="text-lg font-bold text-white">
              {scoreDetails?.food?.applicable ? `${scoreDetails.food.score}%` : scoreDetails?.food?.score !== undefined ? `${scoreDetails.food.score}%` : 'N/A'}
            </span>
          </div>

          <div className="bg-slate-950/60 p-3.5 rounded-2xl border border-slate-800">
            <span className="text-[11px] font-semibold text-slate-400 block mb-0.5">Água Consumida</span>
            <span className="text-lg font-bold text-blue-400">{waterConsumedMl} ml</span>
          </div>
        </div>
      </header>

      {/* 5 CARDS DIÁRIOS INTERATIVOS */}
      <div className="space-y-5">
        {/* 1. CARD ALIMENTAÇÃO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-md">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <Utensils size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">1. Alimentação</h2>
                <p className="text-xs text-slate-400">Regras do plano alimentar e refeições ativas</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-bold text-emerald-400">
                {scoreDetails.food.score}% Score
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {meals.map((meal) => (
              <div
                key={meal.id}
                className="bg-slate-950/50 p-3 rounded-2xl border border-slate-800/80 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-200">{meal.name}</span>
                </div>

                {/* Opções de Status */}
                <div className="grid grid-cols-5 gap-1 text-xs">
                  {[
                    { key: 'yes', label: 'Sim', color: 'bg-emerald-600 text-white' },
                    { key: 'partial', label: 'Parcial', color: 'bg-yellow-600 text-white' },
                    { key: 'no', label: 'Não', color: 'bg-rose-600 text-white' },
                    { key: 'free_meal', label: 'Livre', color: 'bg-purple-600 text-white' },
                    { key: 'not_applicable', label: 'N/A', color: 'bg-slate-700 text-slate-300' },
                  ].map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => handleMealStatusChange(meal.id, opt.key)}
                      className={clsx(
                        'py-1.5 px-2 rounded-lg font-semibold transition-all text-center cursor-pointer',
                        meal.status === opt.key
                          ? opt.color
                          : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. CARD TREINO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-md">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center">
                <Dumbbell size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">2. Treino de Força</h2>
                <p className="text-xs text-slate-400">
                  {workoutPlanned ? 'Treino planejado para hoje' : workoutRestPlanned ? 'Dia de descanso planejado (Off)' : 'Planejamento livre'}
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-orange-400">
              {scoreDetails.workout.score}% Score
            </span>
          </div>

          <div className="space-y-4">
            {/* Status Treinou */}
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-2">Treinou hoje?</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: 'yes', label: 'Sim, treinei' },
                  { key: 'off', label: 'Off (Descanso planejado)' },
                  { key: 'no', label: 'Não treinei' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      const updated = { ...workout, status: opt.key as any }
                      setWorkout(updated)
                      handleSavePillars(meals, updated)
                    }}
                    className={clsx(
                      'py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer text-center',
                      workout.status === opt.key
                        ? opt.key === 'yes'
                          ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                          : opt.key === 'off'
                          ? 'bg-slate-700 text-white'
                          : 'bg-rose-600 text-white'
                        : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700 hover:text-white'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Detalhes se Treinou */}
            {workout.status === 'yes' && (
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1">Duração (minutos)</label>
                    <input
                      type="number"
                      value={workout.duration_minutes || ''}
                      onChange={(e) => {
                        const updated = { ...workout, duration_minutes: Number(e.target.value) || 0 }
                        setWorkout(updated)
                        handleSavePillars(meals, updated)
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
                      placeholder="60"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1">Intensidade</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { key: 'light', label: 'Leve' },
                        { key: 'moderate', label: 'Moderada' },
                        { key: 'intense', label: 'Intensa' },
                      ].map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            const updated = { ...workout, intensity: item.key as any }
                            setWorkout(updated)
                            handleSavePillars(meals, updated)
                          }}
                          className={clsx(
                            'py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer',
                            workout.intensity === item.key
                              ? 'bg-orange-500 text-slate-950 font-bold'
                              : 'bg-slate-800 text-slate-400 hover:text-white'
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Grupos Musculares */}
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">Grupos Musculares Trabalhados</label>
                  <div className="flex flex-wrap gap-1.5">
                    {MUSCLE_GROUPS.map((g) => {
                      const isSelected = workout.muscle_groups.includes(g)
                      return (
                        <button
                          key={g}
                          type="button"
                          onClick={() => toggleMuscleGroup(g)}
                          className={clsx(
                            'px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer',
                            isSelected
                              ? 'bg-orange-600 text-white font-bold'
                              : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-white'
                          )}
                        >
                          {g}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. CARD CARDIO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-md">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center">
                <Heart size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">3. Cardio</h2>
                <p className="text-xs text-slate-400">Corrida, caminhada, bike ou outras atividades</p>
              </div>
            </div>
            <span className="text-xs font-bold text-red-400">
              {scoreDetails.cardio.applicable ? `${scoreDetails.cardio.score}% Score` : 'Opcional hoje'}
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-400">Fez exercício cardiovascular hoje?</label>
              <div className="flex gap-2">
                {[
                  { key: true, label: 'Sim' },
                  { key: false, label: 'Não' },
                ].map((opt) => (
                  <button
                    key={String(opt.key)}
                    type="button"
                    onClick={() => {
                      const updated = { ...cardio, performed: opt.key }
                      setCardio(updated)
                      handleSavePillars(meals, workout, updated)
                    }}
                    className={clsx(
                      'py-1.5 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer',
                      cardio.performed === opt.key
                        ? opt.key
                          ? 'bg-red-600 text-white shadow-md shadow-red-600/20'
                          : 'bg-slate-700 text-white'
                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {cardio.performed && (
              <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1.5">Tipo de Cardio</label>
                    <div className="flex flex-wrap gap-1.5">
                      {CARDIO_TYPES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => {
                            const updated = { ...cardio, activity_type: t }
                            setCardio(updated)
                            handleSavePillars(meals, workout, updated)
                          }}
                          className={clsx(
                            'px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer',
                            cardio.activity_type === t
                              ? 'bg-red-600 text-white font-bold'
                              : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1">Duração (minutos)</label>
                    <input
                      type="number"
                      value={cardio.duration_minutes || ''}
                      onChange={(e) => {
                        const updated = { ...cardio, duration_minutes: Number(e.target.value) || 0 }
                        setCardio(updated)
                        handleSavePillars(meals, workout, updated)
                      }}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                      placeholder="30"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4. CARD ÁGUA */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-md">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Droplet size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">4. Hidratação</h2>
                <p className="text-xs text-slate-400">Meta diária: {waterTarget} ml</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-base font-black text-blue-400">{waterConsumedMl}</span>
              <span className="text-xs text-slate-500 font-bold"> / {waterTarget} ml</span>
            </div>
          </div>

          {/* Barra de Progresso */}
          <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden mb-5 border border-slate-800">
            <div
              className="bg-gradient-to-r from-blue-600 to-cyan-400 h-full rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, waterPercent)}%` }}
            />
          </div>

          {/* Botões Rápidos */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-400 block">Adicionar rapidamente:</label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {[200, 250, 300, 350, 500].map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => handleQuickWater(amount)}
                  disabled={isPending}
                  className="py-2.5 px-3 bg-blue-950/40 hover:bg-blue-900/60 border border-blue-800/40 text-blue-300 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus size={14} />
                  <span>+{amount} ml</span>
                </button>
              ))}

              <button
                type="button"
                onClick={handleUndoWater}
                disabled={isPending || waterConsumedMl === 0}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Desfazer último lançamento"
              >
                <RotateCcw size={14} />
                <span>Desfazer</span>
              </button>
            </div>
          </div>
        </section>

        {/* 5. CARD SONO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-5 md:p-6 shadow-md">
          <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Moon size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">5. Sono & Recuperação</h2>
                <p className="text-xs text-slate-400">Tempo de sono e qualidade</p>
              </div>
            </div>
            <span className="text-xs font-bold text-indigo-400">
              {scoreDetails.sleep.score}% Score
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Tempo Total de Sono (minutos)</label>
              <input
                type="number"
                value={sleep.sleep_minutes || ''}
                onChange={(e) => {
                  const updated = { ...sleep, sleep_minutes: Number(e.target.value) || 0 }
                  setSleep(updated)
                  handleSavePillars(meals, workout, cardio, updated)
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                placeholder="Ex: 480 (8h)"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                {Math.floor((sleep.sleep_minutes || 0) / 60)}h {((sleep.sleep_minutes || 0) % 60)}min
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Qualidade do Sono (0 a 100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={sleep.sleep_score || ''}
                onChange={(e) => {
                  const updated = { ...sleep, sleep_score: Number(e.target.value) || 0 }
                  setSleep(updated)
                  handleSavePillars(meals, workout, cardio, updated)
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                placeholder="85"
              />
              <span className="text-[11px] text-indigo-400 font-bold mt-1 block">
                Nota: {Math.round((sleep.sleep_score || 0) / 10)}/10
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Classificação Automática</label>
              <div className="mt-1">
                {(sleep.sleep_minutes || 0) < 420 ? (
                  <span className="text-xs font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-3 py-1.5 rounded-xl block text-center">
                    Abaixo do recomendado (&lt;7h)
                  </span>
                ) : (sleep.sleep_minutes || 0) < 480 ? (
                  <span className="text-xs font-bold text-blue-400 bg-blue-950/60 border border-blue-500/30 px-3 py-1.5 rounded-xl block text-center">
                    Aceitável (7h a 8h)
                  </span>
                ) : (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1.5 rounded-xl block text-center">
                    Adequado (≥8h)
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* MODAL FINALIZAR DIA */}
      {showFinalizeModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 max-w-md w-full rounded-3xl p-6 shadow-2xl space-y-5 animate-scale-up">
            <div className="text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto mb-3 font-black text-2xl">
                ⚔️
              </div>
              <h3 className="text-xl font-black text-white">Finalizar Registro do Dia</h3>
              <p className="text-xs text-slate-400 mt-1">Confira o resumo antes de computar seu XP diário</p>
            </div>

            {/* Resumo dos Pilares */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Alimentação:</span>
                <span className="font-bold text-white">{scoreDetails.food.score} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Treino de Força:</span>
                <span className="font-bold text-white">{scoreDetails.workout.score} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cardio:</span>
                <span className="font-bold text-white">{scoreDetails.cardio.applicable ? `${scoreDetails.cardio.score} pts` : 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Água ({waterConsumedMl}ml):</span>
                <span className="font-bold text-white">{scoreDetails.water.score} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sono:</span>
                <span className="font-bold text-white">{scoreDetails.sleep.score} pts</span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between text-sm">
                <span className="font-bold text-white">Score Final:</span>
                <span className="font-black text-amber-400">{scoreDetails.totalScore}/100</span>
              </div>
            </div>

            {/* Previsão de XP */}
            <div className="bg-amber-950/40 border border-amber-500/30 p-3.5 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-amber-300 block">Recompensa Prevista</span>
                <span className="text-[11px] text-slate-400">
                  +10 Check-in + {Math.floor(scoreDetails.totalScore * 0.5)} Score {scoreDetails.totalScore >= 80 ? '+ 20 Invictus' : ''}
                </span>
              </div>
              <span className="text-lg font-black text-amber-400">
                +{10 + Math.floor(scoreDetails.totalScore * 0.5) + (scoreDetails.totalScore >= 80 ? 20 : 0)} XP
              </span>
            </div>

            {scoreDetails.totalScore >= 80 && (
              <div className="text-center p-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs flex items-center justify-center gap-1.5">
                <ShieldCheck size={16} />
                <span>Parabéns! Este dia será coroado como DIA INVICTUS!</span>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowFinalizeModal(false)}
                disabled={isPending}
                className="flex-1 py-2.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                Voltar e Editar
              </button>
              <button
                type="button"
                onClick={handleFinalizeDay}
                disabled={isPending}
                className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors shadow-lg shadow-amber-500/20 cursor-pointer"
              >
                {isPending ? 'Salvando...' : 'Confirmar e Finalizar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
