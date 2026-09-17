'use client'
// @ts-nocheck

import React, { useState } from 'react';
import { 
  TrendingDown, 
  Target, 
  Activity, 
  Droplets,
  Calendar,
  ChevronDown,
  Pill,
  UtensilsCrossed,
  ArrowLeft,
  Flame
} from 'lucide-react';
import { 
  Line, BarChart, Bar, AreaChart, Area, 
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend
} from 'recharts';
import Link from 'next/link';
import { PatientPhotoComparison, type PhotoSet } from './patient-photo-comparison';
import { PatientFeedbackCalendar, type CalendarFeedbackItem } from './patient-feedback-calendar';

export default function PatientDashboard({ 
  patientName,
  patientInitials,
  patientId,
  planInfo,
  goal,
  evolutionData,
  hungerPatternData,
  metrics,
  calendarFeedbacks = [],
  photoSets = [],
  firstPhotoSet = null,
  latestPhotoSet = null,
  today,
  latestFeedback,
  latestPhotos,
  alerts
}: {
  patientName: string;
  patientInitials: string;
  patientId?: string;
  planInfo: string;
  goal?: string;
  evolutionData: any[];
  hungerPatternData: any[];
  metrics: {
    weightLost: string;
    currentWeight: string;
    avgAdherence: string;
    avgCardio: string;
    currentWater: string;
  };
  calendarFeedbacks?: CalendarFeedbackItem[];
  photoSets?: PhotoSet[];
  firstPhotoSet?: PhotoSet | null;
  latestPhotoSet?: PhotoSet | null;
  today?: string;
  latestFeedback?: any;
  latestPhotos?: any[];
  alerts: any[];
}) {
  const [selectedPeriod, setSelectedPeriod] = useState('Todo histórico');

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      {/* Top Navbar */}
      <header aria-label="Contexto do paciente" className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <Link href="/nutricionista/pacientes" className="mr-2 text-slate-400 hover:text-slate-600 transition-colors p-1 rounded-lg hover:bg-slate-100">
            <ArrowLeft size={22} />
          </Link>
          <div className="w-10 h-10 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm">
            {patientInitials}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 leading-tight">{patientName}</h1>
            <p className="text-sm text-slate-500">{planInfo}</p>
            {goal && <p className="text-xs text-slate-500 mt-0.5">{goal}</p>}
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {patientId && (
            <Link
              href={`/nutricionista/pacientes/${patientId}/habitos`}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg text-xs font-bold transition-colors shadow-2xs"
            >
              <Flame size={14} className="text-orange-500" />
              <span>Diário de Hábitos</span>
            </Link>
          )}
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-medium transition-colors">
            <Calendar size={16} />
            {selectedPeriod}
            <ChevronDown size={14} />
          </button>
        </div>
      </header>

      {/* Navegação Rápida entre Seções */}
      <nav aria-label="Seções do prontuário" className="bg-white border-b border-slate-200 px-6 py-2.5 flex items-center gap-6 text-sm font-semibold text-slate-600">
        <a href="#evolucao" className="hover:text-blue-600 transition-colors">Evolução</a>
        <a href="#registros" className="hover:text-blue-600 transition-colors">Registros e Calendário</a>
        <a href="#fotos" className="hover:text-blue-600 transition-colors">Comparação de Fotos</a>
        {patientId && (
          <Link
            href={`/nutricionista/pacientes/${patientId}/habitos`}
            className="text-amber-700 hover:text-amber-800 flex items-center gap-1.5 transition-colors font-bold ml-auto"
          >
            <Flame size={15} className="text-orange-500" />
            <span>Controle de Hábitos (Diário Invictus)</span>
          </Link>
        )}
      </nav>

      <main className="p-6 max-w-7xl mx-auto space-y-8">
        
        {/* Barra de Alertas Clínicos */}
        {alerts && alerts.length > 0 && (
          <div className="flex flex-col md:flex-row gap-4">
            {alerts.map((alert, idx) => (
              <div key={idx} className={`flex-1 ${alert.type === 'adjustment' ? 'bg-orange-50 border-orange-200' : 'bg-blue-50 border-blue-200'} border p-4 rounded-xl flex items-start gap-3 shadow-2xs`}>
                {alert.type === 'adjustment' ? <UtensilsCrossed className="text-orange-600 shrink-0 mt-0.5" size={20} /> : <Pill className="text-blue-600 shrink-0 mt-0.5" size={20} />}
                <div>
                  <h4 className={`text-sm font-bold ${alert.type === 'adjustment' ? 'text-orange-900' : 'text-blue-900'}`}>{alert.title}</h4>
                  <p className={`text-sm ${alert.type === 'adjustment' ? 'text-orange-800' : 'text-blue-800'} mt-1`}>{alert.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Cards de Resumo (KPIs) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><TrendingDown size={20}/></div>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{metrics.weightLost}</span>
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium mb-1">Peso Atual</p>
              <h3 className="text-2xl font-bold text-slate-800">{metrics.currentWeight}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg"><Target size={20}/></div>
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium mb-1">Média de Adesão</p>
              <h3 className="text-2xl font-bold text-slate-800">{metrics.avgAdherence}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-purple-100 text-purple-600 rounded-lg"><Activity size={20}/></div>
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium mb-1">Cardio Semanal (Média)</p>
              <h3 className="text-2xl font-bold text-slate-800">{metrics.avgCardio}</h3>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
            <div className="flex justify-between items-start mb-4">
              <div className="p-2 bg-cyan-100 text-cyan-600 rounded-lg"><Droplets size={20}/></div>
            </div>
            <div>
              <p className="text-slate-500 text-sm font-medium mb-1">Hidratação Atual</p>
              <h3 className="text-2xl font-bold text-slate-800">{metrics.currentWater}</h3>
            </div>
          </div>
        </div>

        {/* Gráficos de Evolução */}
        <div id="evolucao" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Evolução de Peso */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2">
            <div className="mb-6">
              <h3 className="text-lg font-bold text-slate-800">Progresso de Peso vs Nível de Apetite</h3>
              <p className="text-sm text-slate-500">Acompanhe a curva de peso (kg) junto com a sensação de apetite (1 a 10).</p>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={evolutionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorWeight" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                  <YAxis yAxisId="left" domain={['dataMin - 1', 'dataMax + 1']} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 10]} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                  
                  <Area yAxisId="left" type="monotone" dataKey="weight" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorWeight)" name="Peso (kg)" />
                  <Line yAxisId="right" type="monotone" dataKey="appetite" name="Apetite (1-10)" stroke="#f43f5e" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar de Fome */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="mb-2">
              <h3 className="text-lg font-bold text-slate-800">Mapa de Fome</h3>
              <p className="text-sm text-slate-500">Picos de fome relatados nas refeições</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={hungerPatternData}>
                  <PolarGrid stroke="#e2e8f0" />
                  <PolarAngleAxis dataKey="meal" tick={{ fill: '#475569', fontSize: 11, fontWeight: 600 }} />
                  <Radar name="Intensidade da Fome" dataKey="maisFome" stroke="#f97316" strokeWidth={2} fill="#f97316" fillOpacity={0.4} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Correlação: Sono x Rendimento */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm lg:col-span-2">
            <div className="mb-6 flex justify-between items-end">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Adesão à Dieta vs. Qualidade do Sono</h3>
                <p className="text-sm text-slate-500">Observe o impacto do sono na adesão.</p>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolutionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                  <YAxis yAxisId="left" orientation="left" domain={[0, 100]} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 10]} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                  
                  <Bar yAxisId="left" dataKey="adherence" name="Adesão (%)" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  <Line yAxisId="right" type="monotone" dataKey="sleep" name="Sono (0-10)" stroke="#8b5cf6" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Correlação: Hidratação x Intestino */}
          <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
            <div className="mb-6 flex justify-between items-end">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Hidratação x Intestino</h3>
                <p className="text-sm text-slate-500">Volume de água (L) vs Frequência (0 a 3).</p>
              </div>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={evolutionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} dy={10} />
                  <YAxis yAxisId="left" domain={[0, 5]} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 4]} axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} hide />
                  <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}/>
                  
                  <Bar yAxisId="left" dataKey="water" name="Água (L)" fill="#06b6d4" radius={[4, 4, 0, 0]} maxBarSize={30} />
                  <Line yAxisId="right" type="monotone" dataKey="bowel" name="Intestino (Frequência)" stroke="#d97706" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Seção 1: Calendário Interativo de Feedbacks com Recuperação de Dados */}
        <PatientFeedbackCalendar 
          feedbacks={calendarFeedbacks} 
          today={today}
        />

        {/* Seção 2: Comparação Fotográfica Antes e Depois (Frente, Costas, Lado) */}
        <PatientPhotoComparison 
          photoSets={photoSets}
          firstSet={firstPhotoSet}
          latestSet={latestPhotoSet}
        />

      </main>
    </div>
  );
}
