'use client'

import { useState } from 'react'
import {
  BarChart3,
  TrendingUp,
  Droplet,
  Dumbbell,
  Heart,
  Moon,
  Utensils,
  ShieldCheck,
  Calendar,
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
  CartesianGrid,
} from 'recharts'
import { formatSleepMinutes } from '@/lib/diario/calculations'

interface AnaliseDashboardProps {
  weeks: any[]
  generalPeriodAverage: any
  foodComplianceTarget: number
  waterTargetMl: number
}

export function AnaliseDashboard({
  weeks,
  generalPeriodAverage,
  foodComplianceTarget,
  waterTargetMl,
}: AnaliseDashboardProps) {
  const [periodFilter, setPeriodFilter] = useState<'4' | '8' | '12'>('8')

  // Limita as semanas conforme o filtro selecionado
  const count = Number(periodFilter)
  const displayedWeeks = weeks.slice(-count)

  const hasData = displayedWeeks.some((w) => w.hasData)

  // Dados formatados para os gráficos Recharts
  const chartData = displayedWeeks.map((w) => ({
    name: w.weekLabel,
    period: w.period,
    foodCompliance: w.foodCompliance,
    trainingDays: w.trainingDays,
    cardioDays: w.cardioDays,
    waterAvgMl: w.waterAvgMl,
    sleepMinutes: w.sleepAvgMinutes,
    sleepHours: w.sleepAvgMinutes ? Number((w.sleepAvgMinutes / 60).toFixed(1)) : null,
  }))

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-8 space-y-8">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-1">
            <BarChart3 size={14} />
            <span>Inteligência & Relatórios</span>
          </div>
          <h1 className="text-3xl font-black text-white">Painel de Análise</h1>
          <p className="text-sm text-slate-400 mt-1">
            Métricas analíticas consolidadas da planilha original e 5 gráficos de evolução clínica.
          </p>
        </div>

        {/* Filtro de Período */}
        <div className="flex gap-1.5 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 self-start md:self-auto">
          {[
            { key: '4', label: 'Últimas 4 semanas' },
            { key: '8', label: '8 semanas' },
            { key: '12', label: '12 semanas' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPeriodFilter(item.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                periodFilter === item.key
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPIS NO TOPO */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <Utensils size={14} className="text-emerald-400" />
            <span>Alimentação</span>
          </div>
          <span className="text-xl font-black text-white">
            {generalPeriodAverage.foodCompliance !== null ? `${generalPeriodAverage.foodCompliance}%` : '-'}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Média do período</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <Dumbbell size={14} className="text-orange-400" />
            <span>Treinos/sem</span>
          </div>
          <span className="text-xl font-black text-white">
            {generalPeriodAverage.trainingDays !== null ? `${generalPeriodAverage.trainingDays}d` : '-'}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Média semanal</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <Heart size={14} className="text-red-400" />
            <span>Cardio/sem</span>
          </div>
          <span className="text-xl font-black text-white">
            {generalPeriodAverage.cardioDays !== null ? `${generalPeriodAverage.cardioDays}d` : '-'}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Sessões médias</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <Droplet size={14} className="text-blue-400" />
            <span>Água Diária</span>
          </div>
          <span className="text-xl font-black text-white">
            {generalPeriodAverage.waterAvgMl !== null ? `${generalPeriodAverage.waterAvgMl} ml` : '-'}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Média (&gt;0 ml)</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <Moon size={14} className="text-indigo-400" />
            <span>Sono Médio</span>
          </div>
          <span className="text-xl font-black text-white">
            {formatSleepMinutes(generalPeriodAverage.sleepAvgMinutes)}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Por noite</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold mb-1">
            <ShieldCheck size={14} className="text-amber-400" />
            <span>Invictus</span>
          </div>
          <span className="text-xl font-black text-amber-400">
            {generalPeriodAverage.invictusDaysCount !== null ? `${generalPeriodAverage.invictusDaysCount}d` : '-'}
          </span>
          <span className="text-[10px] text-slate-500 block mt-0.5">Dias por semana</span>
        </div>
      </div>

      {/* TABELA RESUMO POR SEMANA (MODELO PLANILHA ORIGINAL) */}
      <section className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h2 className="font-bold text-white text-base">Tabela Resumo por Semana</h2>
            <p className="text-xs text-slate-400">Consolidação idêntica à planilha oficial (Terça → Segunda)</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950/60 text-slate-400 uppercase tracking-wider font-bold border-b border-slate-800">
              <tr>
                <th className="py-3 px-3">Semana</th>
                <th className="py-3 px-3">Período</th>
                <th className="py-3 px-3 text-center">% Refeições</th>
                <th className="py-3 px-3 text-center">Dias Treino</th>
                <th className="py-3 px-3 text-center">Tempo Treino</th>
                <th className="py-3 px-3 text-center">Dias Cardio</th>
                <th className="py-3 px-3 text-center">Tempo Cardio</th>
                <th className="py-3 px-3 text-center">Consumo Água</th>
                <th className="py-3 px-3 text-center">Tempo Sono</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-medium text-slate-300">
              {displayedWeeks.map((w, idx) => (
                <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                  <td className="py-3 px-3 font-bold text-white">{w.weekLabel}</td>
                  <td className="py-3 px-3 text-slate-400">{w.period}</td>
                  <td className="py-3 px-3 text-center font-bold text-emerald-400">
                    {w.foodCompliance !== null ? `${w.foodCompliance}%` : '-'}
                  </td>
                  <td className="py-3 px-3 text-center">{w.trainingDays}d</td>
                  <td className="py-3 px-3 text-center">
                    {w.trainingAvgDuration !== null ? `${w.trainingAvgDuration} min` : '-'}
                  </td>
                  <td className="py-3 px-3 text-center">{w.cardioDays}d</td>
                  <td className="py-3 px-3 text-center">
                    {w.cardioAvgDuration !== null ? `${w.cardioAvgDuration} min` : '-'}
                  </td>
                  <td className="py-3 px-3 text-center text-blue-400 font-semibold">
                    {w.waterAvgMl !== null ? `${w.waterAvgMl} ml` : '-'}
                  </td>
                  <td className="py-3 px-3 text-center">{formatSleepMinutes(w.sleepAvgMinutes)}</td>
                </tr>
              ))}

              {/* LINHA: MÉDIA GERAL DO PERÍODO */}
              <tr className="bg-slate-950 font-black text-amber-300 border-t-2 border-amber-500/40">
                <td colSpan={2} className="py-3.5 px-3 uppercase tracking-wider text-xs">
                  MÉDIA GERAL DO PERÍODO
                </td>
                <td className="py-3.5 px-3 text-center text-emerald-400">
                  {generalPeriodAverage.foodCompliance !== null ? `${generalPeriodAverage.foodCompliance}%` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center">
                  {generalPeriodAverage.trainingDays !== null ? `${generalPeriodAverage.trainingDays}d` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center">
                  {generalPeriodAverage.trainingAvgDuration !== null ? `${generalPeriodAverage.trainingAvgDuration} min` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center">
                  {generalPeriodAverage.cardioDays !== null ? `${generalPeriodAverage.cardioDays}d` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center">
                  {generalPeriodAverage.cardioAvgDuration !== null ? `${generalPeriodAverage.cardioAvgDuration} min` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center text-blue-400">
                  {generalPeriodAverage.waterAvgMl !== null ? `${generalPeriodAverage.waterAvgMl} ml` : '-'}
                </td>
                <td className="py-3.5 px-3 text-center">
                  {formatSleepMinutes(generalPeriodAverage.sleepAvgMinutes)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 5 GRÁFICOS OFICIAIS RECHARTS */}
      {!hasData ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-10 text-center space-y-2">
          <TrendingUp size={36} className="mx-auto text-amber-500/40 mb-2" />
          <h3 className="font-bold text-white text-base">Seu painel será construído conforme você registrar seus dias</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Finalize seu primeiro dia para começar a acompanhar as curvas de tendência e adesão às metas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* GRÁFICO 1: ADESÃO SEMANAL À DIETA */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-md space-y-3">
            <div>
              <h3 className="font-bold text-white text-sm">1. Adesão Semanal à Dieta</h3>
              <p className="text-[11px] text-slate-400">Cumprimento médio (%) com linha de meta alimentar</p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <ReferenceLine y={foodComplianceTarget} stroke="#10b981" strokeDasharray="4 4" label={{ value: `Meta ${foodComplianceTarget}%`, fill: '#10b981', fontSize: 10 }} />
                  <Line type="monotone" dataKey="foodCompliance" name="Cumprimento (%)" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4, fill: '#f59e0b' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* GRÁFICO 2: FREQUÊNCIA DE ATIVIDADE FÍSICA */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-md space-y-3">
            <div>
              <h3 className="font-bold text-white text-sm">2. Frequência de Atividade Física</h3>
              <p className="text-[11px] text-slate-400">Dias de Treino vs. Dias de Cardio na semana</p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis domain={[0, 7]} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="trainingDays" name="Treino (dias)" fill="#f97316" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="cardioDays" name="Cardio (dias)" fill="#ef4444" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* GRÁFICO 3: ADESÃO À DIETA VS. FREQUÊNCIA DE TREINO (DUAL AXIS) */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-md space-y-3">
            <div>
              <h3 className="font-bold text-white text-sm">3. Adesão à Dieta vs. Frequência de Treino</h3>
              <p className="text-[11px] text-slate-400">Dieta no eixo primário (%) e Treino no eixo secundário (dias)</p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis yAxisId="left" domain={[0, 100]} stroke="#10b981" fontSize={11} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 7]} stroke="#f97316" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line yAxisId="left" type="monotone" dataKey="foodCompliance" name="Alimentação (%)" stroke="#10b981" strokeWidth={2.5} connectNulls />
                  <Line yAxisId="right" type="monotone" dataKey="trainingDays" name="Treino (dias)" stroke="#f97316" strokeWidth={2.5} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* GRÁFICO 4: EVOLUÇÃO DO TEMPO MÉDIO DE SONO */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-md space-y-3">
            <div>
              <h3 className="font-bold text-white text-sm">4. Evolução do Tempo Médio de Sono</h3>
              <p className="text-[11px] text-slate-400">Horas de sono com referências de 7h e 8h</p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis domain={[4, 10]} stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                    formatter={(val: any) => [`${val} horas`, 'Sono Médio']}
                  />
                  <ReferenceLine y={7} stroke="#3b82f6" strokeDasharray="3 3" label={{ value: 'Mín 7h', fill: '#3b82f6', fontSize: 10 }} />
                  <ReferenceLine y={8} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Ideal 8h', fill: '#10b981', fontSize: 10 }} />
                  <Line type="monotone" dataKey="sleepHours" name="Sono (horas)" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, fill: '#6366f1' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* GRÁFICO 5: CONSUMO MÉDIO DE ÁGUA */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-md space-y-3 md:col-span-2">
            <div>
              <h3 className="font-bold text-white text-sm">5. Consumo Médio de Água</h3>
              <p className="text-[11px] text-slate-400">Ingestão média em ml (somente dias &gt; 0) com meta diária</p>
            </div>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis domain={[0, Math.max(waterTargetMl * 1.3, 4000)]} stroke="#64748b" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }} />
                  <ReferenceLine y={waterTargetMl} stroke="#06b6d4" strokeDasharray="4 4" label={{ value: `Meta ${waterTargetMl} ml`, fill: '#06b6d4', fontSize: 10 }} />
                  <Bar dataKey="waterAvgMl" name="Água (ml)" fill="#0284c7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
