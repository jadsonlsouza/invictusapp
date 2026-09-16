'use client'

import React, { useState, useCallback, useTransition, useEffect, useRef } from 'react';
import Link from 'next/link'
import { 
  Scale, 
  Smile, 
  Frown, 
  Meh, 
  TrendingUp, 
  TrendingDown, 
  Droplets,
  Activity,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { submitFeedbackAction } from '@/app/(app)/paciente/feedback/actions'
import { feedbackSchema, type FeedbackData, type FeedbackMediaKind } from '@/lib/feedback/schema'
import { FeedbackUpload } from './upload'

export default function PatientAssessmentForm({ cycleKey, existing }: { cycleKey: string; existing?: FeedbackData }) {
  const [formData, setFormData] = useState<Partial<FeedbackData>>(existing ?? {
    fastingWeight: undefined,
    adherence: 100,
    adherenceReason: '',
    sleepHours: 7,
    sleepQuality: 5,
    appetite: 5,
    mostHungryMeal: '',
    leastHungryMeal: '',
    waterLiters: 2.0,
    bowelFrequency: '1x ao dia',
    trainingPerformance: 3,
    cardioDays: 0,
    cardioMinutes: 0,
    newMedication: false,
    medicationDetails: '',
    needsAdjustment: false,
    adjustmentDetails: '',
    notes: '',
    media: []
  });

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 4;
  
  const [error, setError] = useState('')
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(!!existing)
  const [uploading, setUploading] = useState<Set<FeedbackMediaKind>>(new Set())
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()

  const handleInputChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? (value === '' ? undefined : Number(value)) : value)
    }));
  };

  const handleSliderChange = (name: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [name]: parseInt(value)
    }));
  };

  const handleMostHungerSelect = (meal: string) => {
    setFormData(prev => ({
      ...prev,
      mostHungryMeal: meal,
      leastHungryMeal: prev.leastHungryMeal === meal ? '' : prev.leastHungryMeal
    }));
  };

  const handleLeastHungerSelect = (meal: string) => {
    setFormData(prev => ({
      ...prev,
      leastHungryMeal: meal,
      mostHungryMeal: prev.mostHungryMeal === meal ? '' : prev.mostHungryMeal
    }));
  };

  const meals = ['Café da Manhã', 'Lanche da Manhã', 'Almoço', 'Lanche da Tarde', 'Jantar', 'Ceia'];
  const bathroomOptions = ['Menos de 1x/dia', '1x ao dia', '2x ao dia', '3x ou mais'];

  const nextStep = () => {
    setError('');
    setCurrentStep(prev => Math.min(prev + 1, totalSteps))
  };
  const prevStep = () => {
    setError('');
    setCurrentStep(prev => Math.max(prev - 1, 1))
  };

  const handleSubmit = () => {
    if (pending || uploading.size) return
    const valid = feedbackSchema.safeParse(formData)
    if (!valid.success) { setError(valid.error.issues[0]?.message ?? 'Confira os campos do formulário.'); return }
    setError('')
    if (needsConfirmation && !replaceExisting) { setError('Confirme a substituição ou mantenha o feedback existente.'); return }
    
    startTransition(async () => {
      try {
        const result = await submitFeedbackAction({ data: formData as FeedbackData, cycleKey, replaceExisting })
        if (result.ok) setSent(true)
        else { setError(result.error); if (result.requiresReplacement) setNeedsConfirmation(true) }
      }
      catch {
        setError('Não foi possível enviar. Suas respostas continuam nesta tela; tente novamente.')
      }
    })
  }

  if (sent) {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-100 p-8 text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-800">Feedback enviado</h2>
          <p className="text-slate-500">Seu nutricionista recebeu o feedback da semana {cycleKey}. O envio foi registrado com a data e o horário atuais.</p>
          <div className="pt-4">
             <Link href="/paciente" className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-6 py-2.5 rounded-xl font-medium transition-colors">Voltar ao painel</Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans text-slate-800 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden transition-all duration-300">
        
        <div className="bg-slate-900 p-6 text-white relative">
          <h1 className="text-xl md:text-2xl font-bold">Acompanhamento de Evolução</h1>
          <p className="text-slate-300 text-sm mt-1">Passo {currentStep} de {totalSteps} — Semana {cycleKey}</p>
        </div>
        <div className="flex gap-1 px-6 pt-6">
          {Array.from({ length: totalSteps }).map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ease-out ${
                currentStep > idx ? 'bg-blue-600' : 'bg-slate-100'
              }`} 
            />
          ))}
        </div>

        <form className="p-6 md:p-8" onSubmit={(e) => e.preventDefault()}>
          
          <div className="min-h-[400px]">
            {/* PASSO 1 */}
            {currentStep === 1 && (
              <section className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-slate-800">Identificação e Medidas</h2>
                  <p className="text-slate-500 text-sm mt-1">Vamos começar com seus dados básicos desta semana.</p>
                </div>
                
                {existing && <p className="p-4 bg-blue-50 text-blue-800 rounded-xl text-sm border border-blue-100">Você já enviou neste ciclo. As respostas atuais foram carregadas; o envio anterior será mantido até você confirmar a substituição no último passo.</p>}

                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-2">
                      <Scale size={16} className="text-slate-500" /> Peso em jejum (kg)
                    </label>
                    <input 
                      type="number" 
                      step="0.1"
                      name="fastingWeight"
                      value={formData.fastingWeight || ''}
                      onChange={handleInputChange}
                      placeholder="Ex: 75.5"
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Fotos do Corpo e Checklist</label>
                  <p className="text-xs text-slate-500 mb-4">Fotos sem filtros ajudam a acompanhar sua evolução. As imagens são privadas e acessíveis a você e ao seu nutricionista.</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    {(['front', 'side', 'back', 'diary'] as const).map(kind => 
                      <FeedbackUpload 
                        key={kind} 
                        kind={kind} 
                        file={formData.media?.find(file => file.kind === kind)} 
                        onUploaded={file => setFormData(current => ({ ...current, media: [...(current.media ?? []).filter(item => item.kind !== kind), file] }))} 
                        onPending={active => setUploading(current => { const next = new Set(current); if (active) next.add(kind); else next.delete(kind); return next })} 
                      />
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* PASSO 2 */}
            {currentStep === 2 && (
              <section className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-slate-800">Adesão e Fisiologia</h2>
                  <p className="text-slate-500 text-sm mt-1">Como o seu corpo reagiu à rotina nos últimos dias?</p>
                </div>

                <div>
                  <label className="flex justify-between text-sm font-medium text-slate-700 mb-4">
                    <span>Adesão à Dieta</span>
                    <span className="text-blue-600 font-bold text-lg">{formData.adherence ?? 100}%</span>
                  </label>
                  <input 
                    type="range" 
                    min="0" 
                    max="100" 
                    value={formData.adherence ?? 100}
                    onChange={(e) => handleSliderChange('adherence', e.target.value)}
                    className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                  {(formData.adherence ?? 100) < 100 && (
                    <div className="mt-4 p-4 bg-orange-50 rounded-xl border border-orange-100 animate-in fade-in slide-in-from-top-2">
                      <label className="block text-sm font-medium text-orange-800 mb-2 flex items-center gap-2">
                        <AlertCircle size={16} /> O que te impediu de seguir 100%?
                      </label>
                      <input 
                        type="text" 
                        name="adherenceReason"
                        value={formData.adherenceReason || ''}
                        onChange={handleInputChange}
                        placeholder="Ex: Evento social no fim de semana..."
                        className="w-full px-4 py-2 border border-orange-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-orange-400"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="flex justify-between text-sm font-medium text-slate-700 mb-4">
                      <span>Horas de Sono</span>
                      <span className="font-bold">{formData.sleepHours ?? 7}h</span>
                    </label>
                    <input 
                        type="number" 
                        step="0.5"
                        name="sleepHours"
                        value={formData.sleepHours || ''}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 focus:bg-white"
                      />
                  </div>
                  <div>
                    <label className="flex justify-between text-sm font-medium text-slate-700 mb-4">
                      <span>Qualidade do Sono</span>
                      <span className="font-bold">{formData.sleepQuality ?? 5} de 10</span>
                    </label>
                    <div className="flex justify-between bg-slate-100 rounded-xl p-1.5">
                      {[0, 2, 4, 6, 8, 10].map(val => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleSliderChange('sleepQuality', val)}
                          className={`flex-1 py-2 text-sm rounded-lg transition-all ${formData.sleepQuality === val ? 'bg-white shadow-sm font-bold text-blue-600' : 'text-slate-500 hover:text-slate-700'}`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="flex justify-between text-sm font-medium text-slate-700 mb-4">
                      <span>Nível de Apetite Diário</span>
                      <span className="font-bold">{formData.appetite ?? 5} de 10</span>
                    </label>
                    <div className="flex items-center gap-4">
                      <Smile size={24} className="text-green-500" />
                      <input 
                        type="range" 
                        min="1" 
                        max="10" 
                        value={formData.appetite ?? 5}
                        onChange={(e) => handleSliderChange('appetite', e.target.value)}
                        className="flex-1 h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-700"
                      />
                      <Frown size={24} className="text-red-500" />
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                      <TrendingUp size={18} className="text-red-500" /> Refeição com MAIOR fome
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {meals.map(meal => (
                        <button
                          key={`most-${meal}`}
                          type="button"
                          onClick={() => handleMostHungerSelect(meal)}
                          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                            formData.mostHungryMeal === meal 
                              ? 'bg-red-100 text-red-700 border-red-200 border shadow-sm' 
                              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {meal}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                      <TrendingDown size={18} className="text-green-500" /> Refeição com MENOR fome
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {meals.map(meal => (
                        <button
                          key={`least-${meal}`}
                          type="button"
                          onClick={() => handleLeastHungerSelect(meal)}
                          className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                            formData.leastHungryMeal === meal 
                              ? 'bg-green-100 text-green-700 border-green-200 border shadow-sm' 
                              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {meal}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* PASSO 3 */}
            {currentStep === 3 && (
              <section className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-slate-800">Hábitos e Treino</h2>
                  <p className="text-slate-500 text-sm mt-1">Detalhes sobre sua hidratação e atividades físicas.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                      <Droplets size={18} className="text-blue-500"/> Ingestão de Água (Litros)
                    </label>
                    <div className="flex items-center">
                      <button 
                        type="button"
                        onClick={() => setFormData(prev => ({...prev, waterLiters: Math.max(0, (prev.waterLiters ?? 2) - 0.5)}))}
                        className="w-12 h-12 flex items-center justify-center bg-slate-100 border border-slate-300 rounded-l-xl hover:bg-slate-200 text-xl font-bold text-slate-600 transition-colors"
                      >
                        -
                      </button>
                      <input 
                        type="number" 
                        value={formData.waterLiters ?? 2}
                        readOnly
                        className="w-24 h-12 text-center border-y border-slate-300 font-bold text-lg bg-white outline-none"
                      />
                      <button 
                        type="button"
                        onClick={() => setFormData(prev => ({...prev, waterLiters: (prev.waterLiters ?? 2) + 0.5}))}
                        className="w-12 h-12 flex items-center justify-center bg-slate-100 border border-slate-300 rounded-r-xl hover:bg-slate-200 text-xl font-bold text-slate-600 transition-colors"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">Frequência no Banheiro</label>
                    <select 
                      name="bowelFrequency"
                      value={formData.bowelFrequency || ''}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white outline-none transition-all"
                    >
                      <option value="" disabled>Selecione...</option>
                      {bathroomOptions.map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3">Rendimento no Treino</label>
                  <div className="flex justify-between bg-slate-50 p-2 rounded-2xl border border-slate-200">
                    {[
                      { val: 1, label: 'Péssimo', icon: <Frown size={28} /> },
                      { val: 2, label: 'Ruim', icon: <Frown size={28} className="opacity-70" /> },
                      { val: 3, label: 'Neutro', icon: <Meh size={28} /> },
                      { val: 4, label: 'Bom', icon: <Smile size={28} className="opacity-70" /> },
                      { val: 5, label: 'Excelente', icon: <Smile size={28} /> }
                    ].map(item => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setFormData(prev => ({...prev, trainingPerformance: item.val}))}
                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl transition-all flex-1 ${
                          formData.trainingPerformance === item.val 
                            ? 'bg-white shadow-md text-blue-600 scale-105 font-bold' 
                            : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {item.icon}
                        <span className="text-xs">{item.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-3 flex items-center gap-2">
                    <Activity size={18} className="text-red-500"/> Volume de Cardio (Semanal)
                  </label>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <input 
                        type="number" 
                        name="cardioDays"
                        value={formData.cardioDays || ''}
                        onChange={handleInputChange}
                        placeholder="Dias/sem"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                      />
                    </div>
                    <div className="flex items-center text-slate-400 font-medium">x</div>
                    <div className="flex-1">
                      <input 
                        type="number" 
                        name="cardioMinutes"
                        value={formData.cardioMinutes || ''}
                        onChange={handleInputChange}
                        placeholder="Min/sessão"
                        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-all bg-slate-50 focus:bg-white"
                      />
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* PASSO 4 */}
            {currentStep === 4 && (
              <section className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-slate-800">Ajustes Clínicos</h2>
                  <p className="text-slate-500 text-sm mt-1">Fatores extras e observações finais para a semana.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-start flex-col gap-3 p-5 bg-slate-50 rounded-xl border border-slate-200">
                    <label className="flex items-center cursor-pointer w-full">
                      <div className="relative">
                        <input type="checkbox" name="newMedication" className="sr-only" checked={formData.newMedication} onChange={handleInputChange} />
                        <div className={`block w-12 h-7 rounded-full transition-colors ${formData.newMedication ? 'bg-blue-500' : 'bg-slate-300'}`}></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${formData.newMedication ? 'transform translate-x-5' : ''}`}></div>
                      </div>
                      <div className="ml-4 text-sm font-medium text-slate-800">Comecei uma medicação nova</div>
                    </label>
                    {formData.newMedication && (
                      <input 
                        type="text" 
                        name="medicationDetails"
                        value={formData.medicationDetails || ''}
                        onChange={handleInputChange}
                        placeholder="Qual medicação e dose?"
                        className="w-full mt-2 px-4 py-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none animate-in fade-in zoom-in-95 duration-200"
                      />
                    )}
                  </div>

                  <div className="flex items-start flex-col gap-3 p-5 bg-slate-50 rounded-xl border border-slate-200">
                    <label className="flex items-center cursor-pointer w-full">
                      <div className="relative">
                        <input type="checkbox" name="needsAdjustment" className="sr-only" checked={formData.needsAdjustment} onChange={handleInputChange} />
                        <div className={`block w-12 h-7 rounded-full transition-colors ${formData.needsAdjustment ? 'bg-blue-500' : 'bg-slate-300'}`}></div>
                        <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${formData.needsAdjustment ? 'transform translate-x-5' : ''}`}></div>
                      </div>
                      <div className="ml-4 text-sm font-medium text-slate-800">Preciso de um ajuste no plano</div>
                    </label>
                    {formData.needsAdjustment && (
                      <input 
                        type="text" 
                        name="adjustmentDetails"
                        value={formData.adjustmentDetails || ''}
                        onChange={handleInputChange}
                        placeholder="Qual ajuste você precisa?"
                        className="w-full mt-2 px-4 py-3 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none animate-in fade-in zoom-in-95 duration-200"
                      />
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Relato livre (Opcional)</label>
                  <textarea 
                    name="notes"
                    value={formData.notes || ''}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder="Como foi a sua semana em geral? Algo a acrescentar?"
                    className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-slate-50 focus:bg-white transition-all"
                  ></textarea>
                </div>
                
                {needsConfirmation && (
                   <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input type="checkbox" className="w-5 h-5 text-blue-600 rounded" checked={replaceExisting} onChange={e => setReplaceExisting(e.target.checked)} />
                        <span className="text-sm font-medium text-orange-900">Confirmo substituir o feedback desta semana</span>
                      </label>
                      <p className="mt-2 text-xs text-orange-800 ml-8">O registro e as imagens anteriores deste ciclo serão substituídos. A revisão voltará para recebido.</p>
                   </div>
                )}
                
              </section>
            )}
          </div>

          {error && <div className="mt-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm">{error}</div>}

          {/* Botões de Navegação */}
          <div className="pt-8 mt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={prevStep}
              disabled={currentStep === 1 || pending || uploading.size > 0}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all ${
                currentStep === 1 
                  ? 'opacity-0 pointer-events-none' 
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
              }`}
            >
              <ChevronLeft size={20} />
              Voltar
            </button>

            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={nextStep}
                disabled={uploading.size > 0}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-xl font-semibold shadow-md shadow-blue-200 transition-all active:scale-95 disabled:opacity-50"
              >
                Próximo
                <ChevronRight size={20} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={pending || uploading.size > 0}
                className="flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white px-8 py-3 rounded-xl font-semibold shadow-md transition-all active:scale-95 disabled:opacity-50"
              >
                {pending ? (
                  <span className="animate-pulse">Enviando...</span>
                ) : (
                  <>
                    <CheckCircle2 size={20} />
                    Finalizar
                  </>
                )}
              </button>
            )}
          </div>

        </form>
      </div>
    </div>
  );
}
