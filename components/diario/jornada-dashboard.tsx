'use client'

import {
  Trophy,
  Flame,
  ShieldCheck,
  Award,
  Crown,
  Droplet,
  Dumbbell,
  Zap,
  Apple,
  CalendarCheck,
  Star,
  Sparkles,
  Footprints,
  CheckCircle2,
  Lock,
} from 'lucide-react'
import clsx from 'clsx'

const ICON_MAP: Record<string, any> = {
  Footprints,
  Flame,
  ShieldCheck,
  Award,
  Crown,
  Droplet,
  Dumbbell,
  Zap,
  Apple,
  CalendarCheck,
  Star,
  Sparkles,
}

interface AchievementItem {
  id: string
  code: string
  name: string
  description: string
  icon: string
  xp_reward: number
  is_unlocked: boolean
  earned_at?: string | null
}

interface MissionItem {
  type: string
  title: string
  description: string
  target: number
  current: number
  completed: boolean
  xp: number
  unit: string
}

interface JornadaDashboardProps {
  progress: {
    totalXp: number
    levelInfo: {
      level: number
      title: string
      currentLevelXp: number
      nextLevelXpRequirement: number
      progressPercent: number
      totalXp: number
    }
    streak: number
    consistency14: {
      invictusCount: number
      totalDays: number
      label: string
    }
    totalInvictusDays: number
    totalFinalizedDays: number
  }
  achievements: AchievementItem[]
  missions: MissionItem[]
}

export function JornadaDashboard({ progress, achievements, missions }: JornadaDashboardProps) {
  const { levelInfo, streak, consistency14, totalInvictusDays } = progress

  const unlockedCount = achievements.filter((a) => a.is_unlocked).length

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-8 space-y-8">
      {/* HERO DO GUERREIRO */}
      <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 border border-amber-500/30 rounded-3xl p-6 md:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 font-black text-3xl shadow-xl shadow-amber-500/25 shrink-0">
              ⚔️
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-widest bg-amber-950/80 border border-amber-500/40 px-2.5 py-0.5 rounded-full">
                  Nível {levelInfo.level}
                </span>
                <span className="text-xs text-slate-400 font-semibold">• Título</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-white mt-1">{levelInfo.title}</h1>
              <p className="text-xs text-slate-300 mt-1">
                {levelInfo.totalXp} XP acumulados na sua jornada Invictus
              </p>
            </div>
          </div>

          {/* Medidores de Consistência */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl text-center min-w-[90px]">
              <span className="flex items-center justify-center gap-1 text-xs font-bold text-orange-400 mb-0.5">
                <Flame size={14} className="fill-orange-400" />
                <span>Streak</span>
              </span>
              <span className="text-xl font-black text-white">{streak} dias</span>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl text-center min-w-[90px]">
              <span className="flex items-center justify-center gap-1 text-xs font-bold text-amber-400 mb-0.5">
                <ShieldCheck size={14} />
                <span>Invictus</span>
              </span>
              <span className="text-xl font-black text-white">{totalInvictusDays}</span>
            </div>

            <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-2xl text-center min-w-[110px]">
              <span className="text-xs font-bold text-blue-400 mb-0.5 block">14 Dias</span>
              <span className="text-sm font-black text-white">{consistency14.label}</span>
            </div>
          </div>
        </div>

        {/* Barra de Progresso para o Próximo Nível */}
        <div className="mt-8 pt-6 border-t border-slate-800/80 relative z-10">
          <div className="flex justify-between items-center text-xs font-bold mb-2">
            <span className="text-slate-300">Progresso para o Nível {levelInfo.level + 1}</span>
            <span className="text-amber-400">
              {levelInfo.currentLevelXp} / {levelInfo.nextLevelXpRequirement} XP ({levelInfo.progressPercent}%)
            </span>
          </div>
          <div className="w-full bg-slate-950 h-3.5 rounded-full overflow-hidden border border-slate-800 p-0.5">
            <div
              className="bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 h-full rounded-full transition-all duration-700 shadow-md shadow-amber-500/30"
              style={{ width: `${levelInfo.progressPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* MISSÕES DA SEMANA */}
      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
              <Sparkles size={14} />
              <span>Ciclo Semanal Atual</span>
            </div>
            <h2 className="font-bold text-white text-base">Missões da Semana</h2>
          </div>
          <span className="text-xs font-bold text-slate-400">
            {missions.filter((m) => m.completed).length}/{missions.length} Concluídas
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {missions.map((m, idx) => {
            const percent = Math.min(100, Math.round((m.current / m.target) * 100))
            return (
              <div
                key={idx}
                className={clsx(
                  'p-4 rounded-2xl border transition-all flex flex-col justify-between gap-3',
                  m.completed
                    ? 'bg-amber-950/20 border-amber-500/40 text-white'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300'
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
                      {m.completed && <CheckCircle2 size={15} className="text-amber-400 shrink-0" />}
                      <span>{m.title}</span>
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{m.description}</p>
                  </div>
                  <span className="text-xs font-bold text-amber-400 shrink-0 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                    +{m.xp} XP
                  </span>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-400 mb-1">
                    <span>
                      Progresso: {m.current} / {m.target} {m.unit}
                    </span>
                    <span>{percent}%</span>
                  </div>
                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div
                      className={clsx(
                        'h-full rounded-full transition-all duration-500',
                        m.completed ? 'bg-amber-400' : 'bg-blue-500'
                      )}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* VITRINE DE CONQUISTAS & BADGES */}
      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
              <Trophy size={14} />
              <span>Galeria de Honra</span>
            </div>
            <h2 className="font-bold text-white text-base">Conquistas & Badges</h2>
          </div>
          <span className="text-xs font-bold text-amber-400">
            {unlockedCount} de {achievements.length} Desbloqueados
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {achievements.map((ach) => {
            const IconComponent = ICON_MAP[ach.icon] || Trophy
            return (
              <div
                key={ach.id}
                className={clsx(
                  'p-4 rounded-2xl border text-center flex flex-col items-center justify-between gap-2 transition-all',
                  ach.is_unlocked
                    ? 'bg-gradient-to-b from-slate-950 to-amber-950/20 border-amber-500/40 shadow-lg shadow-amber-500/5'
                    : 'bg-slate-950/40 border-slate-800/60 opacity-60'
                )}
              >
                <div
                  className={clsx(
                    'w-12 h-12 rounded-2xl flex items-center justify-center font-black transition-transform',
                    ach.is_unlocked
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-800 text-slate-600'
                  )}
                >
                  {ach.is_unlocked ? <IconComponent size={24} /> : <Lock size={20} />}
                </div>

                <div>
                  <h3 className={clsx('font-bold text-xs', ach.is_unlocked ? 'text-white' : 'text-slate-400')}>
                    {ach.name}
                  </h3>
                  <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">{ach.description}</p>
                </div>

                <div className="pt-1">
                  <span
                    className={clsx(
                      'text-[10px] font-bold px-2 py-0.5 rounded-full',
                      ach.is_unlocked
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-slate-800 text-slate-500'
                    )}
                  >
                    +{ach.xp_reward} XP
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
