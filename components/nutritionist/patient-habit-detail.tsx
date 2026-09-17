'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  Flame,
  Heart,
  Moon,
  Shield,
  Sparkles,
  Trophy,
  Utensils,
  Droplet,
  ExternalLink,
  Clock,
  Check,
  X,
  Minus
} from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
  CartesianGrid
} from 'recharts'
import type { PatientFullHabitReport } from '@/lib/diario/service'

interface PatientHabitDetailProps {
  report: PatientFullHabitReport
}

export default function PatientHabitDetailView({ report }: PatientHabitDetailProps) {
  const {
    patientInfo,
    goals,
    progress,
    mealDefinitions,
    workoutSchedule,
    cardioSchedule,
    weeklySummaries,
    achievements,
    weeklyMissions,
    recentLogs
  } = report

  const [activeTab, setActiveTab] = useState<'graficos' | 'semanas' | 'diario' | 'metas' | 'gamificacao'>('graficos')
  const [periodFilter, setPeriodFilter] = useState<'4' | '8' | '12'>('8')
  const [dailyFilter, setDailyFilter] = useState<'all' | 'invictus' | 'workout' | 'cardio' | 'water' | 'sleep'>('all')
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null)

  // Chart data from weekly summaries
  const count = Number(periodFilter)
  const displayedWeeks = (weeklySummaries?.weeks || []).slice(-count)

  const chartData = displayedWeeks.map((w: any) => ({
    name: w.weekLabel,
    period: w.period,
    foodCompliance: w.foodCompliance,
    trainingDays: w.trainingDays,
    cardioDays: w.cardioDays,
    cardioMinutes: w.cardioDays * (w.cardioAvgDuration || 0),
    waterAvgMl: w.waterAvgMl,
    sleepMinutes: w.sleepAvgMinutes,
    sleepHours: w.sleepAvgMinutes ? Number((w.sleepAvgMinutes / 60).toFixed(1)) : null,
  }))

  const generalAvg = weeklySummaries?.generalPeriodAverage || {}

  // Filtered daily logs
  const filteredDailyLogs = recentLogs.filter(log => {
    if (dailyFilter === 'invictus') return log.is_invictus_day
    if (dailyFilter === 'workout') return log.workout?.status === 'yes'
    if (dailyFilter === 'cardio') return !!log.cardio?.performed
    if (dailyFilter === 'water') return log.water_amount >= (goals?.water_daily_target_ml || 3000)
    if (dailyFilter === 'sleep') return (log.sleep?.sleep_minutes || 0) >= (goals?.sleep_ideal_minutes || 480)
    return true
  })

  // Initials
  const initials = patientInfo.fullName
    .split(' ')
    .filter(Boolean)
    .map(p => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'P'

  const unlockedAchCount = achievements.filter(a => a.is_unlocked).length

  // Days of week map
  const weekdays = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']

  return (
    <main className="bg-slate-50 min-h-screen text-slate-800">
      <div className="max-w-7xl mx-auto p-4 md:p-8 space-y-6">
        
        {/* TOP HEADER */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 md:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link
                href="/nutricionista/habitos"
                className="p-2.5 text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                title="Voltar para a lista de hábitos"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black text-lg flex items-center justify-center shadow-xs">
                {initials}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-xl md:text-2xl font-black text-slate-900 leading-tight">
                    {patientInfo.fullName}
                  </h1>
                  {patientInfo.consultancyStatus === 'active' && (
                    <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      Consultoria Ativa
                    </span>
                  )}
                  {patientInfo.consultancyStatus === 'free' && (
                    <span className="text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-0.5 rounded-full">
                      Acesso Livre ao Diário
                    </span>
                  )}
                  {patientInfo.consultancyStatus === 'expired' && (
                    <span className="text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      Plano Expirado
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500 mt-1 flex-wrap">
                  <span>{patientInfo.email || 'Sem e-mail'}</span>
                  {patientInfo.whatsapp && <span>• {patientInfo.whatsapp}</span>}
                  {patientInfo.planInfo && <span>• {patientInfo.planInfo}</span>}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 self-start md:self-auto">
              {patientInfo.patientId && (
                <Link
                  href={`/nutricionista/pacientes/${patientInfo.patientId}`}
                  className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors"
                >
                  <ExternalLink size={14} />
                  <span>Ver Prontuário Clínico</span>
                </Link>
              )}
            </div>
          </div>

          {/* GAMIFICATION STRIP */}
          <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1"><Flame size={14} className="text-orange-500" /> Sequência</span>
                <span className="font-bold text-orange-600">Streak</span>
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {progress.streak} {progress.streak === 1 ? 'dia' : 'dias'}
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1"><Trophy size={14} className="text-amber-500" /> Nível & XP</span>
                <span className="text-[11px] font-medium text-slate-400">{progress.totalXp} XP</span>
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                Nível {progress.levelInfo.level}
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1"><Shield size={14} className="text-emerald-500" /> Dias Invictus</span>
                <span className="text-[11px] text-emerald-600 font-semibold">100% Metas</span>
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {progress.totalInvictusDays} {progress.totalInvictusDays === 1 ? 'dia' : 'dias'}
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1"><Sparkles size={14} className="text-purple-500" /> Conquistas</span>
                <span className="text-[11px] text-purple-600 font-semibold">Badges</span>
              </div>
              <div className="text-xl font-black text-slate-900 mt-1">
                {unlockedAchCount} / {achievements.length}
              </div>
            </div>
          </div>
        </div>

        {/* METRICS SUMMARY CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
              <Utensils size={14} className="text-emerald-600" />
              <span>Adesão Dieta</span>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {generalAvg.foodCompliance !== null && generalAvg.foodCompliance !== undefined ? `${generalAvg.foodCompliance}%` : '-'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Meta: {goals?.food_compliance_target_percent || 80}%</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
              <Dumbbell size={14} className="text-blue-600" />
              <span>Treino / Sem</span>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {generalAvg.trainingDays !== null && generalAvg.trainingDays !== undefined ? `${generalAvg.trainingDays}d` : '-'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Meta: {goals?.workout_weekly_target || 5} dias/sem</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
              <Heart size={14} className="text-rose-600" />
              <span>Cardio / Sem</span>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {generalAvg.cardioDays !== null && generalAvg.cardioDays !== undefined ? `${generalAvg.cardioDays}d` : '-'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Meta: {goals?.cardio_weekly_target_minutes || 180} min</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
              <Droplet size={14} className="text-cyan-600" />
              <span>Água / Dia</span>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {generalAvg.waterAvgMl !== null && generalAvg.waterAvgMl !== undefined ? `${generalAvg.waterAvgMl} ml` : '-'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Meta: {goals?.water_daily_target_ml || 3000} ml</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs col-span-2 md:col-span-1">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 mb-1">
              <Moon size={14} className="text-indigo-600" />
              <span>Sono / Dia</span>
            </div>
            <div className="text-2xl font-black text-slate-900">
              {generalAvg.sleepAvgMinutes !== null && generalAvg.sleepAvgMinutes !== undefined ? `${(generalAvg.sleepAvgMinutes / 60).toFixed(1)} h` : '-'}
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">Ideal: {goals ? (goals.sleep_ideal_minutes / 60).toFixed(1) : '8.0'} h</p>
          </div>
        </div>

        {/* TABS NAVIGATION */}
        <div className="flex border-b border-slate-200 gap-2 overflow-x-auto pb-px">
          {[
            { key: 'graficos', label: 'Evolução Clínica (5 Gráficos)' },
            { key: 'semanas', label: 'Consolidação Semanal' },
            { key: 'diario', label: `Registros Diários (${recentLogs.length})` },
            { key: 'metas', label: 'Metas & Rotina Planejada' },
            { key: 'gamificacao', label: 'Jornada & Gamificação' },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.key
                  ? 'border-blue-600 text-blue-600 bg-white rounded-t-xl'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB CONTENT */}

        {/* TAB 1: GRÁFICOS */}
        {activeTab === 'graficos' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Gráficos de Evolução Clínica</h3>
                <p className="text-xs text-slate-500">Métricas semanais consolidadas calculadas a partir dos registros diários reais.</p>
              </div>
              <div className="flex gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
                {[
                  { key: '4', label: '4 semanas' },
                  { key: '8', label: '8 semanas' },
                  { key: '12', label: '12 semanas' },
                ].map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPeriodFilter(item.key as any)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      periodFilter === item.key
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Gráfico 1: Dieta */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Utensils size={18} className="text-emerald-600" />
                    <h4 className="font-bold text-slate-800 text-sm">Cumprimento da Dieta (%)</h4>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Meta: {goals?.food_compliance_target_percent || 80}%
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                      <ReferenceLine y={goals?.food_compliance_target_percent || 80} stroke="#10b981" strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="foodCompliance" name="Cumprimento (%)" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 2: Treino */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Dumbbell size={18} className="text-blue-600" />
                    <h4 className="font-bold text-slate-800 text-sm">Frequência de Treino (Dias)</h4>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    Meta: {goals?.workout_weekly_target || 5} dias
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis domain={[0, 7]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                      <ReferenceLine y={goals?.workout_weekly_target || 5} stroke="#3b82f6" strokeDasharray="4 4" />
                      <Bar dataKey="trainingDays" name="Dias Realizados" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 3: Cardio */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Heart size={18} className="text-rose-600" />
                    <h4 className="font-bold text-slate-800 text-sm">Volume de Cardio (Dias)</h4>
                  </div>
                  <span className="text-xs font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                    Meta: {goals?.cardio_weekly_target_sessions || 4} sessões
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis domain={[0, 7]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                      <ReferenceLine y={goals?.cardio_weekly_target_sessions || 4} stroke="#f43f5e" strokeDasharray="4 4" />
                      <Bar dataKey="cardioDays" name="Sessões Realizadas" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 4: Água */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Droplet size={18} className="text-cyan-600" />
                    <h4 className="font-bold text-slate-800 text-sm">Média de Água (ml/dia)</h4>
                  </div>
                  <span className="text-xs font-semibold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200">
                    Meta: {goals?.water_daily_target_ml || 3000} ml
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis domain={[0, 'auto']} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                      <ReferenceLine y={goals?.water_daily_target_ml || 3000} stroke="#06b6d4" strokeDasharray="4 4" />
                      <Bar dataKey="waterAvgMl" name="Média Água (ml)" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={36} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Gráfico 5: Sono */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs lg:col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Moon size={18} className="text-indigo-600" />
                    <h4 className="font-bold text-slate-800 text-sm">Média de Sono (Horas/noite)</h4>
                  </div>
                  <span className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                    Ideal: {goals ? (goals.sleep_ideal_minutes / 60).toFixed(1) : '8.0'}h
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <YAxis domain={[0, 12]} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                      <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
                      <ReferenceLine y={goals ? goals.sleep_ideal_minutes / 60 : 8} stroke="#6366f1" strokeDasharray="4 4" />
                      <Line type="monotone" dataKey="sleepHours" name="Horas de Sono" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CONSOLIDAÇÃO SEMANAL */}
        {activeTab === 'semanas' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Tabela de Consolidação Semanal</h3>
              <p className="text-xs text-slate-500">Histórico completo de indicadores semanais da rotina do paciente.</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600 border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-700 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-3">Semana</th>
                    <th className="py-3 px-3">Período</th>
                    <th className="py-3 px-3">Adesão Alimentar</th>
                    <th className="py-3 px-3">Treinos</th>
                    <th className="py-3 px-3">Cardio</th>
                    <th className="py-3 px-3">Água Média</th>
                    <th className="py-3 px-3">Sono Médio</th>
                    <th className="py-3 px-3">Dias Invictus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedWeeks.map((week: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-3 font-bold text-slate-900">{week.weekLabel}</td>
                      <td className="py-3 px-3 text-slate-500 whitespace-nowrap">{week.period}</td>
                      <td className="py-3 px-3">
                        {week.foodCompliance !== null ? (
                          <span className={`font-bold ${week.foodCompliance >= (goals?.food_compliance_target_percent || 80) ? 'text-emerald-600' : 'text-slate-700'}`}>
                            {week.foodCompliance}%
                          </span>
                        ) : '-'}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900">{week.trainingDays}d</span>
                        {week.trainingAvgDuration ? <span className="text-[10px] text-slate-400 ml-1">({week.trainingAvgDuration}m)</span> : ''}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900">{week.cardioDays}d</span>
                        {week.cardioAvgDuration ? <span className="text-[10px] text-slate-400 ml-1">({week.cardioAvgDuration}m)</span> : ''}
                      </td>
                      <td className="py-3 px-3">{week.waterAvgMl ? `${week.waterAvgMl} ml` : '-'}</td>
                      <td className="py-3 px-3">{week.sleepAvgMinutes ? `${Math.floor(week.sleepAvgMinutes / 60)}h ${week.sleepAvgMinutes % 60}m` : '-'}</td>
                      <td className="py-3 px-3">
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Shield size={12} /> {week.invictusDaysCount}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {/* Linha de Médias Gerais */}
                  <tr className="bg-slate-100/70 font-bold text-slate-900 border-t-2 border-slate-300">
                    <td className="py-3 px-3" colSpan={2}>MÉDIA DO PERÍODO</td>
                    <td className="py-3 px-3 text-emerald-700">{generalAvg.foodCompliance !== null && generalAvg.foodCompliance !== undefined ? `${generalAvg.foodCompliance}%` : '-'}</td>
                    <td className="py-3 px-3">{generalAvg.trainingDays !== null && generalAvg.trainingDays !== undefined ? `${generalAvg.trainingDays}d` : '-'}</td>
                    <td className="py-3 px-3">{generalAvg.cardioDays !== null && generalAvg.cardioDays !== undefined ? `${generalAvg.cardioDays}d` : '-'}</td>
                    <td className="py-3 px-3">{generalAvg.waterAvgMl ? `${generalAvg.waterAvgMl} ml` : '-'}</td>
                    <td className="py-3 px-3">{generalAvg.sleepAvgMinutes ? `${Math.floor(generalAvg.sleepAvgMinutes / 60)}h` : '-'}</td>
                    <td className="py-3 px-3">{generalAvg.invictusDaysCount ?? '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: REGISTROS DIÁRIOS */}
        {activeTab === 'diario' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
              <div>
                <h3 className="text-base font-bold text-slate-900">Histórico de Registros Diários</h3>
                <p className="text-xs text-slate-500">Auditoria detalhada refeição por refeição, treino, cardio e sono.</p>
              </div>

              {/* Filtro de tipo de dia */}
              <div className="flex flex-wrap gap-1">
                {[
                  { key: 'all', label: 'Todos' },
                  { key: 'invictus', label: '🛡️ Dias Invictus' },
                  { key: 'workout', label: 'Treino' },
                  { key: 'cardio', label: 'Cardio' },
                  { key: 'water', label: 'Água' },
                  { key: 'sleep', label: 'Sono' },
                ].map(item => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDailyFilter(item.key as any)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                      dailyFilter === item.key
                        ? 'bg-slate-900 text-white font-semibold'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredDailyLogs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
                Nenhum registro encontrado com o filtro selecionado.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredDailyLogs.map(log => {
                  const isExpanded = expandedLogId === log.id
                  const logDate = new Date(log.date + 'T12:00:00Z')
                  const formattedDate = new Intl.DateTimeFormat('pt-BR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long'
                  }).format(logDate)

                  const mealsYes = log.meals.filter(m => m.status === 'yes').length
                  const totalActiveMeals = log.meals.filter(m => m.status !== 'not_applicable').length

                  return (
                    <div
                      key={log.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition-all"
                    >
                      {/* LOG HEADER */}
                      <div
                        onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl text-xs font-bold text-center w-14 ${
                            log.is_invictus_day
                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                              : 'bg-slate-100 text-slate-700'
                          }`}>
                            <div className="text-[10px] uppercase font-semibold text-slate-500">Score</div>
                            <div className="text-base font-extrabold">{log.daily_score ?? '-'}</div>
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900 text-sm capitalize">{formattedDate}</h4>
                              {log.is_invictus_day && (
                                <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-200 flex items-center gap-0.5">
                                  <Shield size={10} /> DIA INVICTUS
                                </span>
                              )}
                              {log.finalized_at && (
                                <span className="text-[10px] font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                  Fechado
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              {log.date} • +{log.daily_xp} XP conquistados
                            </div>
                          </div>
                        </div>

                        {/* RESUMO DIÁRIO */}
                        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
                          <div className="flex items-center gap-1" title="Refeições cumpridas">
                            <Utensils size={14} className="text-emerald-600" />
                            <span>{mealsYes}/{totalActiveMeals}</span>
                          </div>

                          <div className="flex items-center gap-1" title="Treino">
                            <Dumbbell size={14} className={log.workout?.status === 'yes' ? 'text-blue-600' : 'text-slate-400'} />
                            <span>{log.workout?.status === 'yes' ? `${log.workout.duration_minutes || 60}m` : (log.workout?.status === 'off' ? 'Desc' : '-')}</span>
                          </div>

                          <div className="flex items-center gap-1" title="Cardio">
                            <Heart size={14} className={log.cardio?.performed ? 'text-rose-600' : 'text-slate-400'} />
                            <span>{log.cardio?.performed ? `${log.cardio.duration_minutes || 30}m` : '-'}</span>
                          </div>

                          <div className="flex items-center gap-1" title="Água">
                            <Droplet size={14} className="text-cyan-600" />
                            <span>{log.water_amount} ml</span>
                          </div>

                          <div className="flex items-center gap-1" title="Sono">
                            <Moon size={14} className="text-indigo-600" />
                            <span>{log.sleep?.sleep_minutes ? `${(log.sleep.sleep_minutes / 60).toFixed(1)}h` : '-'}</span>
                          </div>

                          <div className="text-slate-400">
                            {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </div>
                        </div>
                      </div>

                      {/* EXPANDED CONTENT: REFEIÇÕES & DETALHES */}
                      {isExpanded && (
                        <div className="p-4 bg-slate-50 border-t border-slate-100 space-y-4">
                          {/* Refeições do dia */}
                          <div>
                            <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                              Refeições do Dia ({log.meals.length})
                            </h5>
                            {log.meals.length === 0 ? (
                              <p className="text-xs text-slate-400">Nenhuma refeição registrada para este dia.</p>
                            ) : (
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                                {log.meals.map(meal => {
                                  const statusBadge = {
                                    yes: { bg: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Cumprida', icon: Check },
                                    partial: { bg: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Parcial', icon: Minus },
                                    no: { bg: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Não Feita', icon: X },
                                    free_meal: { bg: 'bg-purple-100 text-purple-800 border-purple-200', label: 'Refeição Livre', icon: Sparkles },
                                    not_applicable: { bg: 'bg-slate-200 text-slate-700 border-slate-300', label: 'N/A', icon: Minus },
                                  }[meal.status as string] || { bg: 'bg-slate-100 text-slate-700 border-slate-200', label: meal.status, icon: Minus }

                                  const IconComponent = statusBadge.icon

                                  return (
                                    <div key={meal.id} className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="font-bold text-slate-800">{meal.name}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex items-center gap-1 ${statusBadge.bg}`}>
                                          <IconComponent size={10} />
                                          {statusBadge.label}
                                        </span>
                                      </div>
                                      {meal.notes && (
                                        <p className="text-[11px] text-slate-500 mt-1 italic">
                                          &ldquo;{meal.notes}&rdquo;
                                        </p>
                                      )}
                                    </div>
                                  )
                                })}
                              </div>
                            )}
                          </div>

                          {/* Notas de treino, cardio e sono */}
                          {(log.workout?.notes || log.cardio?.notes || log.sleep?.notes) && (
                            <div className="pt-2 border-t border-slate-200 text-xs space-y-1">
                              <span className="font-bold text-slate-700">Observações adicionais do paciente:</span>
                              {log.workout?.notes && <p className="text-slate-600">• <strong>Treino:</strong> {log.workout.notes}</p>}
                              {log.cardio?.notes && <p className="text-slate-600">• <strong>Cardio:</strong> {log.cardio.notes}</p>}
                              {log.sleep?.notes && <p className="text-slate-600">• <strong>Sono:</strong> {log.sleep.notes}</p>}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: METAS & ROTINA PLANEJADA */}
        {activeTab === 'metas' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Metas Numéricas Vigentes */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Metas Vigentes Cadastradas</h4>
                  <p className="text-xs text-slate-500">Parâmetros de corte para pontuação, cálculo de Dias Invictus e consistência.</p>
                </div>

                {!goals ? (
                  <p className="text-sm text-slate-400">O paciente ainda não configurou as metas no aplicativo.</p>
                ) : (
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Cumprimento Alimentar Meta:</span>
                      <span className="font-bold text-emerald-600">{goals.food_compliance_target_percent}%</span>
                    </div>

                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Meta Semanal de Treino:</span>
                      <span className="font-bold text-blue-600">{goals.workout_weekly_target} dias ({goals.workout_target_duration_minutes} min/sessão)</span>
                    </div>

                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Meta Semanal de Cardio:</span>
                      <span className="font-bold text-rose-600">{goals.cardio_weekly_target_minutes} min ({goals.cardio_weekly_target_sessions} sessões)</span>
                    </div>

                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Meta Diária de Água:</span>
                      <span className="font-bold text-cyan-600">{goals.water_daily_target_ml} ml</span>
                    </div>

                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Sono Ideal:</span>
                      <span className="font-bold text-indigo-600">{(goals.sleep_ideal_minutes / 60).toFixed(1)} horas</span>
                    </div>

                    <div className="flex justify-between py-2 border-b border-slate-100">
                      <span className="text-slate-600">Sono Mínimo Tolerado:</span>
                      <span className="font-bold text-slate-700">{(goals.sleep_min_minutes / 60).toFixed(1)} horas</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Refeições da Rotina */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Grade de Refeições Cadastradas</h4>
                  <p className="text-xs text-slate-500">Refeições que o paciente acompanha diariamente.</p>
                </div>

                {mealDefinitions.length === 0 ? (
                  <p className="text-sm text-slate-400">Nenhuma refeição cadastrada.</p>
                ) : (
                  <div className="space-y-2">
                    {mealDefinitions.map((meal, i) => (
                      <div key={meal.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 text-sm">
                        <span className="font-semibold text-slate-800">{meal.name}</span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${meal.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                          {meal.is_active ? 'Ativa' : 'Inativa'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Escala Semanal Planejada de Treino e Cardio */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Escala Semanal Planejada (Treino & Cardio)</h4>
                <p className="text-xs text-slate-500">Dias da semana em que o paciente planejou treinar e fazer cardio.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-7 gap-3">
                {[1, 2, 3, 4, 5, 6, 0].map(weekday => {
                  const wSched = workoutSchedule.find((w: any) => w.weekday === weekday)
                  const cSched = cardioSchedule.find((c: any) => c.weekday === weekday)

                  return (
                    <div key={weekday} className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-center">
                      <div className="font-bold text-xs text-slate-700 mb-2">{weekdays[weekday]}</div>
                      <div className="space-y-1.5 text-[11px]">
                        <div className={`p-1.5 rounded-lg font-medium ${
                          wSched?.type === 'training'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-slate-200 text-slate-600'
                        }`}>
                          {wSched?.type === 'training' ? `Treino (${wSched.planned_duration_minutes}m)` : 'Descanso'}
                        </div>

                        <div className={`p-1.5 rounded-lg font-medium ${
                          cSched?.planned
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-slate-100 text-slate-400'
                        }`}>
                          {cSched?.planned ? `Cardio (${cSched.planned_duration_minutes}m)` : 'Sem cardio'}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: GAMIFICAÇÃO & MISSÕES */}
        {activeTab === 'gamificacao' && (
          <div className="space-y-6">
            {/* Missões da Semana */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-slate-900 text-base">Missões da Semana</h4>
                <p className="text-xs text-slate-500">Desafios semanais para manter a constância e acelerar o ganho de XP.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {weeklyMissions.length === 0 ? (
                  <p className="text-sm text-slate-400 col-span-3">Nenhuma missão iniciada nesta semana.</p>
                ) : (
                  weeklyMissions.map((m: any) => (
                    <div key={m.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">{m.mission_type}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${m.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                          {m.completed ? 'Concluída' : 'Em andamento'}
                        </span>
                      </div>
                      <div className="text-lg font-black text-slate-900">
                        {m.current_progress} / {m.target_value}
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2">
                        <div
                          className="bg-amber-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.round((m.current_progress / m.target_value) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Quadro de Conquistas */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 text-base">Quadro de Conquistas (Badges)</h4>
                  <p className="text-xs text-slate-500">Medalhas desbloqueadas por disciplina e recordes atingidos.</p>
                </div>
                <span className="text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1 rounded-full">
                  {unlockedAchCount} de {achievements.length} desbloqueadas
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {achievements.map((ach: any) => (
                  <div
                    key={ach.id}
                    className={`p-4 rounded-xl border transition-all flex items-start gap-3 ${
                      ach.is_unlocked
                        ? 'bg-amber-50/60 border-amber-200'
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className={`p-2.5 rounded-xl text-xl shrink-0 ${ach.is_unlocked ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-400'}`}>
                      {ach.icon || '🏆'}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h5 className="font-bold text-slate-900 text-xs leading-tight">{ach.name}</h5>
                        {ach.is_unlocked && <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">{ach.description}</p>
                      <div className="flex items-center gap-2 mt-2 text-[10px]">
                        <span className="font-bold text-amber-700">+{ach.xp_reward} XP</span>
                        {ach.earned_at && (
                          <span className="text-slate-400">
                            Desbloqueada em {new Date(ach.earned_at).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  )
}
