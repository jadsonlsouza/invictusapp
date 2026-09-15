'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Target,
  Utensils,
  Dumbbell,
  Heart,
  Droplet,
  Moon,
  User,
  Plus,
  Trash2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react'
import clsx from 'clsx'
import { saveGoalsAction } from '@/app/(app)/paciente/diario/actions'

const WEEKDAYS = [
  { id: 1, label: 'Segunda' },
  { id: 2, label: 'Terça' },
  { id: 3, label: 'Quarta' },
  { id: 4, label: 'Quinta' },
  { id: 5, label: 'Sexta' },
  { id: 6, label: 'Sábado' },
  { id: 0, label: 'Domingo' },
]

interface MetasFormProps {
  initialProfile: {
    name: string
    timezone: string
    week_start_day: number
  }
  initialGoals: any
  initialMeals: any[]
  initialWorkoutSchedule: any[]
  initialCardioSchedule: any[]
}

export function MetasForm({
  initialProfile,
  initialGoals,
  initialMeals,
  initialWorkoutSchedule,
  initialCardioSchedule,
}: MetasFormProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [savedSuccess, setSavedSuccess] = useState(false)

  // Perfil
  const [profile, setProfile] = useState({
    name: initialProfile.name || '',
    timezone: initialProfile.timezone || 'America/Sao_Paulo',
    week_start_day: initialProfile.week_start_day ?? 2,
  })

  // Metas Numéricas
  const [goals, setGoals] = useState({
    food_compliance_target_percent: initialGoals?.food_compliance_target_percent || 80,
    workout_weekly_target: initialGoals?.workout_weekly_target || 5,
    workout_target_duration_minutes: initialGoals?.workout_target_duration_minutes || 60,
    cardio_weekly_target_minutes: initialGoals?.cardio_weekly_target_minutes || 180,
    cardio_weekly_target_sessions: initialGoals?.cardio_weekly_target_sessions || 4,
    water_daily_target_ml: initialGoals?.water_daily_target_ml || 3000,
    sleep_min_hours: initialGoals ? Math.floor(initialGoals.sleep_min_minutes / 60) : 7,
    sleep_ideal_hours: initialGoals ? Math.floor(initialGoals.sleep_ideal_minutes / 60) : 8,
  })

  // Refeições
  const [meals, setMeals] = useState<any[]>(
    initialMeals.length > 0
      ? initialMeals
      : [
          { name: 'Café da Manhã', display_order: 0, is_active: true },
          { name: 'Lanche da Manhã', display_order: 1, is_active: true },
          { name: 'Almoço', display_order: 2, is_active: true },
          { name: 'Lanche da Tarde', display_order: 3, is_active: true },
          { name: 'Jantar', display_order: 4, is_active: true },
          { name: 'Ceia', display_order: 5, is_active: true },
        ]
  )

  // Cronograma de Treino por dia da semana
  const [workoutSchedule, setWorkoutSchedule] = useState(
    WEEKDAYS.map((w) => {
      const existing = initialWorkoutSchedule.find((s) => s.weekday === w.id)
      return {
        weekday: w.id,
        type: existing ? existing.type : w.id === 0 || w.id === 3 ? 'rest' : 'training',
        planned_duration_minutes: existing?.planned_duration_minutes || 60,
      }
    })
  )

  // Cronograma de Cardio por dia da semana
  const [cardioSchedule, setCardioSchedule] = useState(
    WEEKDAYS.map((w) => {
      const existing = initialCardioSchedule.find((s) => s.weekday === w.id)
      return {
        weekday: w.id,
        planned: existing ? existing.planned : w.id !== 0,
        planned_duration_minutes: existing?.planned_duration_minutes || 30,
      }
    })
  )

  const handleToggleMeal = (index: number) => {
    const updated = [...meals]
    updated[index].is_active = !updated[index].is_active
    setMeals(updated)
  }

  const handleMealNameChange = (index: number, name: string) => {
    const updated = [...meals]
    updated[index].name = name
    setMeals(updated)
  }

  const handleAddMeal = () => {
    setMeals([
      ...meals,
      {
        name: `Refeição ${meals.length + 1}`,
        display_order: meals.length,
        is_active: true,
      },
    ])
  }

  const handleRemoveMeal = (index: number) => {
    setMeals(meals.filter((_, idx) => idx !== index))
  }

  const handleSave = () => {
    startTransition(async () => {
      await saveGoalsAction({
        food_compliance_target_percent: Number(goals.food_compliance_target_percent),
        workout_weekly_target: Number(goals.workout_weekly_target),
        workout_target_duration_minutes: Number(goals.workout_target_duration_minutes),
        cardio_weekly_target_minutes: Number(goals.cardio_weekly_target_minutes),
        cardio_weekly_target_sessions: Number(goals.cardio_weekly_target_sessions),
        water_daily_target_ml: Number(goals.water_daily_target_ml),
        sleep_min_minutes: Number(goals.sleep_min_hours) * 60,
        sleep_ideal_minutes: Number(goals.sleep_ideal_hours) * 60,
        timezone: profile.timezone,
        week_start_day: profile.week_start_day,
        meals,
        workout_schedule: workoutSchedule,
        cardio_schedule: cardioSchedule,
      })

      setSavedSuccess(true)
      setTimeout(() => {
        router.push('/paciente')
      }, 1200)
    })
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
            <Target size={14} />
            <span>Configuração Estratégica</span>
          </div>
          <h1 className="text-3xl font-black text-white">Minhas Metas</h1>
          <p className="text-sm text-slate-400 mt-1">
            Defina os parâmetros do seu plano. Todos os relatórios respeitam o histórico de alterações.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={isPending}
          className="px-6 py-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-sm transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          {isPending ? (
            <span>Salvando Metas...</span>
          ) : savedSuccess ? (
            <>
              <CheckCircle2 size={18} />
              <span>Metas Salvas!</span>
            </>
          ) : (
            <>
              <Sparkles size={18} />
              <span>Salvar Minhas Metas</span>
            </>
          )}
        </button>
      </div>

      <div className="space-y-6">
        {/* 1. PERFIL E CICLO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center font-bold">
              <User size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Perfil & Ciclo Semanal</h2>
              <p className="text-xs text-slate-400">Preferências temporais da sua jornada</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Início do Ciclo Semanal</label>
              <select
                value={profile.week_start_day}
                onChange={(e) => setProfile({ ...profile, week_start_day: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              >
                <option value={2}>Terça-feira → Segunda-feira (Padrão Original Planilha)</option>
                <option value={1}>Segunda-feira → Domingo</option>
                <option value={0}>Domingo → Sábado</option>
              </select>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Altera a composição dos resumos e gráficos semanais futuros.
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Fuso Horário (Timezone)</label>
              <select
                value={profile.timezone}
                onChange={(e) => setProfile({ ...profile, timezone: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
              >
                <option value="America/Sao_Paulo">Horário de Brasília (GMT-3)</option>
                <option value="America/Fortaleza">Fortaleza (GMT-3)</option>
                <option value="America/Manaus">Manaus (GMT-4)</option>
                <option value="America/Cuiaba">Cuiabá (GMT-4)</option>
                <option value="America/Rio_Branco">Rio Branco (GMT-5)</option>
              </select>
            </div>
          </div>
        </section>

        {/* 2. ALIMENTAÇÃO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <Utensils size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">Metas de Alimentação</h2>
                <p className="text-xs text-slate-400">Defina suas refeições ativas e alvo de cumprimento</p>
              </div>
            </div>
            <div>
              <span className="text-xs font-bold text-emerald-400">Meta: {goals.food_compliance_target_percent}%</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Meta de Aderência Alimentar (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={goals.food_compliance_target_percent}
                onChange={(e) => setGoals({ ...goals, food_compliance_target_percent: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">Default sugerido: 80%</span>
            </div>
          </div>

          {/* Refeições personalizadas */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-semibold text-slate-300">Refeições do Seu Plano</label>
              <button
                type="button"
                onClick={handleAddMeal}
                className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
              >
                <Plus size={14} />
                <span>Adicionar Refeição</span>
              </button>
            </div>

            <div className="space-y-2">
              {meals.map((meal, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800"
                >
                  <input
                    type="checkbox"
                    checked={meal.is_active}
                    onChange={() => handleToggleMeal(index)}
                    className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
                  />
                  <input
                    type="text"
                    value={meal.name}
                    onChange={(e) => handleMealNameChange(index, e.target.value)}
                    className="flex-1 bg-transparent text-sm text-white focus:outline-none"
                    placeholder="Nome da refeição"
                  />
                  {meals.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMeal(index)}
                      className="text-slate-500 hover:text-rose-400 transition-colors p-1 cursor-pointer"
                      title="Excluir refeição"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. TREINO & DESCANSO PLANEJADO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-400 flex items-center justify-center">
              <Dumbbell size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Metas de Treino & Descanso</h2>
              <p className="text-xs text-slate-400">Dias planejados de treino e dias de descanso (Off)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Treinos Planejados por Semana</label>
              <input
                type="number"
                min="1"
                max="7"
                value={goals.workout_weekly_target}
                onChange={(e) => setGoals({ ...goals, workout_weekly_target: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Duração Alvo por Sessão (minutos)</label>
              <input
                type="number"
                min="15"
                max="180"
                value={goals.workout_target_duration_minutes}
                onChange={(e) => setGoals({ ...goals, workout_target_duration_minutes: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>

          {/* Planejamento dos Dias */}
          <div>
            <label className="text-xs font-semibold text-slate-300 block mb-2">Cronograma Semanal Programado</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {workoutSchedule.map((ws, idx) => {
                const weekdayObj = WEEKDAYS.find((w) => w.id === ws.weekday)
                const isTraining = ws.type === 'training'
                return (
                  <button
                    key={ws.weekday}
                    type="button"
                    onClick={() => {
                      const updated = [...workoutSchedule]
                      updated[idx].type = isTraining ? 'rest' : 'training'
                      setWorkoutSchedule(updated)
                    }}
                    className={clsx(
                      'p-2.5 rounded-xl text-center border transition-all cursor-pointer',
                      isTraining
                        ? 'bg-orange-600/20 border-orange-500/50 text-orange-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400'
                    )}
                  >
                    <span className="text-[11px] font-bold block">{weekdayObj?.label}</span>
                    <span className="text-[10px] mt-0.5 block font-semibold">
                      {isTraining ? 'Treino' : 'Descanso (Off)'}
                    </span>
                  </button>
                )
              })}
            </div>
            <span className="text-[11px] text-slate-500 mt-2 block">
              Dias marcados como "Descanso (Off)" são tratados como descanso planejado e nunca contam como falha.
            </span>
          </div>
        </section>

        {/* 4. CARDIO */}
        <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-400 flex items-center justify-center">
              <Heart size={20} />
            </div>
            <div>
              <h2 className="font-bold text-white text-base">Metas de Cardio</h2>
              <p className="text-xs text-slate-400">Minutos e sessões semanais</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Meta Semanal de Cardio (minutos)</label>
              <input
                type="number"
                min="0"
                max="600"
                value={goals.cardio_weekly_target_minutes}
                onChange={(e) => setGoals({ ...goals, cardio_weekly_target_minutes: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">Exemplo padrão: 180 minutos</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Sessões Planejadas por Semana</label>
              <input
                type="number"
                min="1"
                max="7"
                value={goals.cardio_weekly_target_sessions}
                onChange={(e) => setGoals({ ...goals, cardio_weekly_target_sessions: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
              />
            </div>
          </div>
        </section>

        {/* 5. ÁGUA & SONO */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Água */}
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
                <Droplet size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">Meta de Água</h2>
                <p className="text-xs text-slate-400">Consumo diário recomendado</p>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">Meta Diária (ml)</label>
              <input
                type="number"
                min="500"
                max="8000"
                step="100"
                value={goals.water_daily_target_ml}
                onChange={(e) => setGoals({ ...goals, water_daily_target_ml: Number(e.target.value) })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">Padrão sugerido: 3000 ml</span>
            </div>
          </section>

          {/* Sono */}
          <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-800">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Moon size={20} />
              </div>
              <div>
                <h2 className="font-bold text-white text-base">Meta de Sono</h2>
                <p className="text-xs text-slate-400">Mínimo e meta ideal diária</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Mínimo (horas)</label>
                <input
                  type="number"
                  min="4"
                  max="10"
                  value={goals.sleep_min_hours}
                  onChange={(e) => setGoals({ ...goals, sleep_min_hours: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">Ex: 7 horas</span>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1">Ideal (horas)</label>
                <input
                  type="number"
                  min="5"
                  max="12"
                  value={goals.sleep_ideal_hours}
                  onChange={(e) => setGoals({ ...goals, sleep_ideal_hours: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
                <span className="text-[11px] text-slate-500 mt-1 block">Ex: 8 horas</span>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
