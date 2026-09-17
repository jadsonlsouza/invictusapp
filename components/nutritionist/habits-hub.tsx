'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Activity,
  Search,
  Flame,
  Shield,
  Award,
  Users,
  CheckCircle2,
  Calendar,
  ChevronRight,
  Sparkles,
  ArrowLeft,
  FileText
} from 'lucide-react'
import type { PatientHabitSummary } from '@/lib/diario/service'

interface HabitsHubProps {
  patients: PatientHabitSummary[]
}

export default function NutritionistHabitsHub({ patients }: HabitsHubProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'active' | 'free' | 'expired' | 'streak'>('all')

  const totalPatients = patients.length
  const withGoals = patients.filter(p => p.hasGoals).length
  const activeStreak = patients.filter(p => p.streak > 0).length
  const totalInvictusDays = patients.reduce((acc, p) => acc + p.invictusDays, 0)

  const normalize = (v: string) => v.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const searchLower = normalize(search.trim())

  const filtered = patients.filter(p => {
    // Search match
    if (searchLower) {
      const matchName = normalize(p.fullName).includes(searchLower)
      const matchEmail = normalize(p.email).includes(searchLower)
      if (!matchName && !matchEmail) return false
    }

    // Tab filter
    if (filter === 'active') return p.consultancyStatus === 'active'
    if (filter === 'free') return p.consultancyStatus === 'free'
    if (filter === 'expired') return p.consultancyStatus === 'expired'
    if (filter === 'streak') return p.streak > 0

    return true
  })

  return (
    <main className="bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto p-6 space-y-8">
        {/* TOP BAR */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            <Link
              href="/nutricionista"
              className="p-2 text-slate-500 hover:text-slate-900 bg-white rounded-full border border-slate-200 shadow-xs transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900">Controle de Hábitos</h1>
                <span className="bg-amber-100 text-amber-800 text-xs font-semibold px-2.5 py-0.5 rounded-full border border-amber-200 flex items-center gap-1">
                  <Sparkles size={12} /> Diário Invictus
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-0.5">
                Acompanhamento universal de hábitos, rotina diária e gamificação de cada paciente (com ou sem consultoria ativa).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/nutricionista/pacientes"
              className="flex items-center space-x-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-100 transition-colors shadow-xs text-sm"
            >
              <Users className="w-4 h-4 text-slate-500" />
              <span>Prontuários Clínicos</span>
            </Link>
          </div>
        </div>

        {/* METRICS SUMMARY */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Total de Pacientes</span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <Users size={18} />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{totalPatients}</div>
            <p className="text-xs text-slate-400 mt-1">Com cadastro na plataforma</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Metas Configuradas</span>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{withGoals}</div>
            <p className="text-xs text-slate-400 mt-1">Pacientes com metas vigentes</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Em Sequência Ativa</span>
              <div className="p-2 bg-orange-50 text-orange-600 rounded-xl">
                <Flame size={18} />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{activeStreak}</div>
            <p className="text-xs text-slate-400 mt-1">Streak atual positivo (🔥)</p>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500 text-xs font-semibold uppercase tracking-wider">Dias Invictus</span>
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
                <Shield size={18} />
              </div>
            </div>
            <div className="text-3xl font-extrabold text-slate-900 mt-2">{totalInvictusDays}</div>
            <p className="text-xs text-slate-400 mt-1">Total acumulado pela base</p>
          </div>
        </div>

        {/* FILTERS & SEARCH */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Buscar paciente por nome ou e-mail..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'all', label: `Todos (${totalPatients})` },
                { key: 'active', label: 'Consultoria Ativa' },
                { key: 'free', label: 'Acesso Livre / Sem Consultoria' },
                { key: 'expired', label: 'Plano Expirado' },
                { key: 'streak', label: '🔥 Com Sequência' },
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key as any)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                    filter === tab.key
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* PATIENTS LIST */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <Activity className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">Nenhum paciente encontrado</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Não localizamos pacientes com os critérios pesquisados. Tente ajustar os filtros ou a busca.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map(patient => {
                const targetId = patient.patientId || patient.profileId
                const initials = patient.fullName
                  .split(' ')
                  .filter(Boolean)
                  .map(p => p[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase() || 'P'

                const colors = ['bg-blue-600', 'bg-indigo-600', 'bg-purple-600', 'bg-emerald-600', 'bg-cyan-600']
                const avatarBg = colors[patient.fullName.length % colors.length]

                return (
                  <div
                    key={patient.profileId}
                    className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all p-5 flex flex-col justify-between group"
                  >
                    <div>
                      {/* CARD HEADER */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-3">
                          <div className={`w-11 h-11 rounded-xl ${avatarBg} text-white font-bold flex items-center justify-center text-sm shadow-xs`}>
                            {initials}
                          </div>
                          <div>
                            <h3 className="font-bold text-slate-900 leading-tight group-hover:text-blue-600 transition-colors">
                              {patient.fullName}
                            </h3>
                            <p className="text-xs text-slate-400 truncate max-w-[180px]">{patient.email || 'Sem e-mail'}</p>
                          </div>
                        </div>

                        {/* STATUS BADGE */}
                        <div>
                          {patient.consultancyStatus === 'active' && (
                            <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                              Consultoria Ativa
                            </span>
                          )}
                          {patient.consultancyStatus === 'free' && (
                            <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full">
                              Acesso Livre
                            </span>
                          )}
                          {patient.consultancyStatus === 'expired' && (
                            <span className="text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                              Plano Expirado
                            </span>
                          )}
                          {patient.consultancyStatus === 'expiring' && (
                            <span className="text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 px-2 py-0.5 rounded-full">
                              Vencendo
                            </span>
                          )}
                          {patient.consultancyStatus === 'scheduled' && (
                            <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-full">
                              Agendado
                            </span>
                          )}
                        </div>
                      </div>

                      {/* STATS STRIP */}
                      <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-center mb-3">
                        <div>
                          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1">
                            <Flame size={12} className="text-orange-500" />
                            <span>Sequência</span>
                          </div>
                          <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                            {patient.streak > 0 ? `${patient.streak}d` : '-'}
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1">
                            <Award size={12} className="text-amber-500" />
                            <span>Nível</span>
                          </div>
                          <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                            Nvl {patient.level}
                          </div>
                        </div>

                        <div>
                          <div className="text-[11px] text-slate-500 font-medium flex items-center justify-center gap-1">
                            <Shield size={12} className="text-emerald-500" />
                            <span>Invictus</span>
                          </div>
                          <div className="font-extrabold text-slate-900 text-sm mt-0.5">
                            {patient.invictusDays}
                          </div>
                        </div>
                      </div>

                      {/* DETAILS & LAST ACTIVITY */}
                      <div className="text-xs text-slate-500 space-y-1 mb-4">
                        <div className="flex items-center justify-between">
                          <span>Metas Cadastradas:</span>
                          <span className={patient.hasGoals ? 'text-emerald-600 font-medium' : 'text-slate-400'}>
                            {patient.hasGoals ? 'Sim' : 'Pendente'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>Último registro:</span>
                          <span className="text-slate-600">
                            {patient.lastActivityDate
                              ? new Date(patient.lastActivityDate + 'T12:00:00Z').toLocaleDateString('pt-BR')
                              : 'Nenhum'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* CARD ACTIONS */}
                    <div className="space-y-2 pt-2 border-t border-slate-100">
                      <Link
                        href={`/nutricionista/habitos/${targetId}`}
                        className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-3 rounded-xl text-xs transition-colors shadow-xs"
                      >
                        <Activity size={14} />
                        <span>Ver Diário de Hábitos</span>
                        <ChevronRight size={14} />
                      </Link>

                      {patient.patientId && (
                        <Link
                          href={`/nutricionista/pacientes/${patient.patientId}`}
                          className="w-full flex items-center justify-center gap-1 text-slate-500 hover:text-slate-800 text-[11px] font-medium py-1 transition-colors"
                        >
                          <FileText size={12} />
                          <span>Abrir Prontuário Clínico</span>
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
