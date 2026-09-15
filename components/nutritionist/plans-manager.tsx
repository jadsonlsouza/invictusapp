'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { 
  CalendarRange, 
  Search, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  User, 
  ArrowRight,
  ArrowLeft,
  Calendar,
  Users
} from 'lucide-react'
import { displayDate } from '@/lib/insights/metrics'
import { whatsappUrl } from '@/lib/domain/feedback-cycle'

export type PatientPlanSummary = {
  patientId: string
  name: string
  email: string
  whatsapp: string
  planId?: string
  startDate?: string
  endDate?: string
  durationMonths?: number
  daysRemaining?: number
  status: 'active' | 'expiring' | 'expired' | 'none'
  progressPercent: number
}

export function PlansManager({
  plansList
}: {
  plansList: PatientPlanSummary[]
}) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'expiring' | 'active' | 'expired'>('all')

  const normalize = (val: string) => val.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

  const filtered = plansList.filter(item => {
    const matchesSearch = normalize(`${item.name} ${item.email}`).includes(normalize(search.trim()))
    const matchesStatus = statusFilter === 'all' ? true : item.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const counts = {
    total: plansList.length,
    active: plansList.filter(p => p.status === 'active').length,
    expiring: plansList.filter(p => p.status === 'expiring').length,
    expired: plansList.filter(p => p.status === 'expired').length,
  }

  return (
    <div className="space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link 
              href="/nutricionista" 
              className="p-1.5 text-slate-400 hover:text-slate-800 bg-white rounded-lg border border-slate-200 transition-colors"
            >
              <ArrowLeft size={16} />
            </Link>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <CalendarRange className="w-7 h-7 text-blue-600" />
              Gestão de Planos & Contratos
            </h1>
          </div>
          <p className="text-slate-500 text-sm">
            Acompanhe o período de acompanhamento de todos os seus pacientes, renovações e prazos de expiração.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div 
          onClick={() => setStatusFilter(statusFilter === 'active' ? 'all' : 'active')}
          className={`bg-white p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            statusFilter === 'active' ? 'ring-2 ring-emerald-500 border-emerald-300' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
              Planos Ativos
            </span>
            <CheckCircle2 size={18} className="text-emerald-500" />
          </div>
          <p className="text-3xl font-black text-slate-900">{counts.active}</p>
          <p className="text-xs text-slate-400 mt-1">Pacientes em acompanhamento regular</p>
        </div>

        <div 
          onClick={() => setStatusFilter(statusFilter === 'expiring' ? 'all' : 'expiring')}
          className={`bg-white p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            statusFilter === 'expiring' ? 'ring-2 ring-amber-500 border-amber-300' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              Vencendo em Breve (≤ 7 dias)
            </span>
            <AlertTriangle size={18} className="text-amber-500" />
          </div>
          <p className="text-3xl font-black text-slate-900">{counts.expiring}</p>
          <p className="text-xs text-slate-400 mt-1">Foco prioritário para contato de renovação</p>
        </div>

        <div 
          onClick={() => setStatusFilter(statusFilter === 'expired' ? 'all' : 'expired')}
          className={`bg-white p-5 rounded-2xl border transition-all cursor-pointer shadow-2xs ${
            statusFilter === 'expired' ? 'ring-2 ring-rose-500 border-rose-300' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
              Planos Vencidos
            </span>
            <XCircle size={18} className="text-rose-500" />
          </div>
          <p className="text-3xl font-black text-slate-900">{counts.expired}</p>
          <p className="text-xs text-slate-400 mt-1">Oportunidade para reativar o acompanhamento</p>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Buscar por paciente ou e-mail..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {[
            { id: 'all', label: `Todos (${counts.total})` },
            { id: 'expiring', label: `A Vencer (${counts.expiring})` },
            { id: 'active', label: `Ativos (${counts.active})` },
            { id: 'expired', label: `Vencidos (${counts.expired})` },
          ].map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id 
                  ? 'bg-blue-600 text-white shadow-2xs' 
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Planos */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(item => (
            <div 
              key={item.patientId}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between space-y-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm shrink-0">
                      {item.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <Link 
                        href={`/nutricionista/pacientes/${item.patientId}`} 
                        className="font-bold text-slate-900 hover:text-blue-600 text-base truncate block"
                      >
                        {item.name}
                      </Link>
                      <p className="text-xs text-slate-400 truncate">{item.email}</p>
                    </div>
                  </div>

                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                    item.status === 'active'
                      ? 'bg-emerald-100 text-emerald-800'
                      : item.status === 'expiring'
                      ? 'bg-amber-100 text-amber-800'
                      : item.status === 'expired'
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}>
                    {item.status === 'active' 
                      ? `${item.daysRemaining} dias restantes` 
                      : item.status === 'expiring'
                      ? `Vence em ${item.daysRemaining} dias`
                      : item.status === 'expired'
                      ? `Vencido`
                      : 'Sem plano'}
                  </span>
                </div>

                {item.startDate && item.endDate ? (
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 text-xs text-slate-600">
                    <div className="flex justify-between items-center">
                      <span>Período Vigente:</span>
                      <strong className="text-slate-800">
                        {displayDate(item.startDate)} → {displayDate(item.endDate)}
                      </strong>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Duração Contratada:</span>
                      <strong className="text-slate-800">{item.durationMonths} meses</strong>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden mt-1">
                      <div 
                        className={`h-full ${
                          item.status === 'active' ? 'bg-emerald-500' : item.status === 'expiring' ? 'bg-amber-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">Nenhum contrato registrado.</p>
                )}
              </div>

              {/* Botões de Ação */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <Link
                  href={`/nutricionista/pacientes/${item.patientId}/plano`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-colors"
                >
                  <Calendar size={13} />
                  Gerenciar / Adicionar tempo
                </Link>

                {item.whatsapp && (
                  <a
                    href={whatsappUrl(
                      item.whatsapp,
                      `Olá, ${item.name}! Vamos conversar sobre a continuidade do seu plano de acompanhamento na Invictus?`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center p-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-xl border border-emerald-200 transition-colors"
                    title="Enviar mensagem no WhatsApp"
                  >
                    <MessageSquare size={16} />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
          Nenhum plano encontrado com os filtros atuais.
        </div>
      )}
    </div>
  )
}
