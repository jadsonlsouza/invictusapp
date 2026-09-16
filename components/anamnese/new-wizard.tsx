'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { anamneseSchema, validateAnamneseStep, type AnamneseDraft, type MediaKind } from '@/lib/anamnese/schema'
import { saveAnamneseDraft, submitAnamnese } from '@/app/(app)/anamnese/actions'
import { PrivateUpload } from '@/components/media/private-upload'
import { ChevronRight, ChevronLeft, CheckCircle2 } from 'lucide-react'

const steps = ['Boas-vindas', 'Identificação', 'Medidas e objetivo', 'Histórico clínico', 'Medicação e exames', 'Hábitos e descanso', 'Atividade física', 'Alimentação e restrições', 'Fome e rotina alimentar', 'Suplementação e fotos']
const fieldSteps: Record<string, number> = { name: 2, email: 2, birthDate: 2, profession: 2, currentWeight: 3, usualWeight: 3, height: 3, goal: 3, diseases: 4, surgeries: 4, familyHistory: 4, medications: 5, examPath: 5, examMime: 5, alcohol: 6, smoking: 6, sleepHours: 6, bedtime: 6, wakeTime: 6, activity: 7, frequency: 7, duration: 7, preferredActivity: 7, allergies: 8, restrictions: 8, hunger: 9, sweets: 9, foodRoutine: 9, supplements: 10, photos: 10 }
const fieldLabels: Record<string, string> = { name: 'Nome', email: 'E-mail', birthDate: 'Nascimento', profession: 'Profissão', currentWeight: 'Peso atual', usualWeight: 'Peso habitual', height: 'Altura', goal: 'Objetivo', diseases: 'Doenças', surgeries: 'Cirurgias', familyHistory: 'Histórico familiar', medications: 'Medicamentos', examPath: 'Exame', examMime: 'Formato do exame', alcohol: 'Álcool', smoking: 'Tabagismo', sleepHours: 'Horas de sono', bedtime: 'Horário de dormir', wakeTime: 'Horário de acordar', activity: 'Atividade física, frequência e duração', frequency: 'Dias por semana', duration: 'Duração da atividade', preferredActivity: 'Atividade preferida', allergies: 'Alergias', restrictions: 'Restrições', hunger: 'Fome', sweets: 'Doces', foodRoutine: 'Rotina alimentar', supplements: 'Suplementos', photos: 'Fotos' }

function Tags({ label, value, onChange }: { label: string; value: string[]; onChange: (value: string[]) => void }) {
  const [entry, setEntry] = useState('')
  const add = () => {
    const text = entry.trim()
    if (text && !value.includes(text) && value.length < 30) onChange([...value, text])
    setEntry('')
  }
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      <div className="flex gap-2">
        <input 
          type="text"
          value={entry} 
          maxLength={200} 
          onChange={event => setEntry(event.target.value)} 
          onKeyDown={event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add() } }}
          className="flex-1 px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white outline-none transition-colors"
        />
        <button 
          type="button" 
          onClick={add}
          className="px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
        >
          Adicionar
        </button>
      </div>
      {value.length > 0 && (
        <ul className="flex flex-wrap gap-2 mt-3">
          {value.map(tag => (
            <li key={tag} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full border border-blue-200 text-sm font-medium">
              <span>{tag}</span>
              <button 
                type="button" 
                aria-label={`Remover ${tag}`} 
                onClick={() => onChange(value.filter(item => item !== tag))}
                className="hover:text-blue-900 transition-colors font-bold text-lg leading-none"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function AnamneseWizard({ initialData, initialStep }: { initialData: AnamneseDraft; initialStep: number }) {
  const [data, setData] = useState<AnamneseDraft>(initialData)
  const [step, setStep] = useState(Math.max(1, Math.min(10, initialStep)))
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [pending, startTransition] = useTransition()
  const [uploadCount, setUploadCount] = useState(0)
  const router = useRouter()

  const set = <K extends keyof AnamneseDraft>(key: K, value: AnamneseDraft[K]) => setData(previous => ({ ...previous, [key]: value }))
  
  const field = (key: keyof AnamneseDraft, label: string, type = 'text', required = true, min?: number, max?: number) => (
    <div key={key}>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <input 
        name={key} 
        type={type} 
        required={required} 
        min={min} 
        max={max} 
        step={type === 'number' ? 'any' : undefined} 
        inputMode={type === 'number' ? 'decimal' : type === 'email' ? 'email' : undefined} 
        value={String(data[key] ?? '')} 
        onChange={event => set(key, type === 'number' ? event.target.value === '' ? undefined : Number(event.target.value) : event.target.value)}
        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-slate-50 focus:bg-white transition-colors"
      />
    </div>
  )
  
  const area = (key: keyof AnamneseDraft, label: string, required = true) => (
    <div key={key}>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      <textarea 
        name={key} 
        required={required} 
        rows={4} 
        maxLength={5000} 
        value={String(data[key] ?? '')} 
        onChange={event => set(key, event.target.value)}
        className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-slate-50 focus:bg-white transition-colors"
      />
    </div>
  )
  
  const toggle = (key: keyof AnamneseDraft, label: string) => (
    <div className="flex items-start flex-col gap-3 p-5 bg-slate-50 rounded-xl border border-slate-200">
      <label className="flex items-center cursor-pointer w-full">
        <div className="relative">
          <input 
            type="checkbox" 
            className="sr-only" 
            checked={!!data[key]} 
            onChange={event => {
              const checked = event.target.checked
              setData(previous => ({ 
                ...previous, 
                [key]: checked, 
                ...(key === 'recentExam' && !checked ? { examPath: undefined, examMime: undefined } : {}), 
                ...(key === 'exercises' && !checked ? { activity: '', frequency: undefined, duration: undefined } : {}) 
              }))
            }} 
          />
          <div className={`block w-12 h-7 rounded-full transition-colors ${data[key] ? 'bg-blue-500' : 'bg-slate-300'}`}></div>
          <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform ${data[key] ? 'transform translate-x-5' : ''}`}></div>
        </div>
        <div className="ml-4 text-sm font-medium text-slate-800">{label}</div>
      </label>
    </div>
  )
  
  const tags = (key: 'diseases' | 'medications' | 'allergies' | 'supplements', label: string) => <Tags label={label} value={data[key] ?? []} onChange={value => set(key, value)} />
  
  const uploaded = async (kind: MediaKind, file: { path: string; mime: string }) => {
    const next = kind === 'exam' ? { ...data, examPath: file.path, examMime: 'application/pdf' as const } : { ...data, photos: [...(data.photos ?? []).filter(photo => photo.view !== kind), { path: file.path, mime: file.mime as 'image/jpeg' | 'image/png' | 'image/webp', view: kind }] }
    setData(next)
    await saveAnamneseDraft(next, step)
    setMessage('Arquivo e rascunho salvos.')
  }
  
  const upload = (kind: MediaKind) => <PrivateUpload key={kind} kind={kind} path={kind === 'exam' ? data.examPath : data.photos?.find(photo => photo.view === kind)?.path} onUploaded={file => uploaded(kind, file)} onPending={active => setUploadCount(count => count + (active ? 1 : -1))} />
  
  const save = (next: number, submit = false) => startTransition(async () => {
    setMessage(''); setErrors([])
    const checked = submit ? anamneseSchema.safeParse(data) : validateAnamneseStep(data, step)
    const issues = checked.success ? [] : checked.error.issues
    if ((next > step || submit) && issues.length) {
      setErrors(issues.map(issue => `Confira o campo ${fieldLabels[String(issue.path[0])] ?? 'informado'} e preencha uma resposta válida.`))
      if (submit) setStep(fieldSteps[String(issues[0].path[0])] ?? step)
      return
    }
    try {
      if (submit) { await submitAnamnese(data); router.push('/paciente'); router.refresh() }
      else { await saveAnamneseDraft(data, next); setStep(next); setMessage('Rascunho salvo. Você pode continuar depois.') }
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível salvar. Tente novamente.') }
  })

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      <header aria-label="Anamnese inicial" className="md:hidden sticky top-0 z-30 border-b border-slate-800 bg-slate-950 px-4 py-3 text-white shadow-lg shadow-slate-950/20">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black text-sm">⚔️</div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-[0.18em] font-semibold text-amber-400">Invictus</p>
              <h1 className="text-sm font-bold truncate">Anamnese inicial</h1>
            </div>
          </div>
          <span className="shrink-0 text-xs font-semibold text-slate-200">Etapa {step} de 10</span>
        </div>
        <div className="mt-3 h-1 rounded-full bg-slate-800 overflow-hidden" aria-hidden="true">
          <div className="h-full rounded-full bg-blue-500 transition-all duration-500" style={{ width: `${Math.round((step / 10) * 100)}%` }} />
        </div>
      </header>
      <div className="p-4 md:p-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden transition-all duration-300">
        <div className="bg-slate-900 p-6 text-white relative">
          <h1 className="text-xl md:text-2xl font-bold">Anamnese Inicial</h1>
          <p className="text-slate-300 text-sm mt-1">Passo {step} de 10 — {Math.round((step / 10) * 100)}%</p>
        </div>
        <div className="flex gap-1 px-6 pt-6">
          {Array.from({ length: 10 }).map((_, idx) => (
            <div 
              key={idx} 
              className={`h-1.5 flex-1 rounded-full transition-all duration-500 ease-out ${
                step > idx ? 'bg-blue-600' : 'bg-slate-100'
              }`} 
            />
          ))}
        </div>

        <form className="p-6 md:p-8" onSubmit={event => { event.preventDefault(); save(Math.min(10, step + 1), step === 10) }}>
          <div className="min-h-[300px]">
            <section className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-500">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-slate-800">{steps[step - 1]}</h2>
              </div>
              
              <fieldset disabled={pending || uploadCount > 0} className="space-y-6">
                {step === 1 && (
                  <div className="space-y-4 text-slate-600">
                    <p>Vamos conhecer sua rotina, sua saúde e seus objetivos para iniciar seu acompanhamento.</p>
                    <p className="text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">São dez etapas. Seu progresso é salvo ao continuar ou ao tocar em Salvar rascunho. Exames e fotos são opcionais e ficam privados para você e seu nutricionista.</p>
                    <p className="font-medium text-slate-800">Conclua a anamnese para liberar seu painel.</p>
                  </div>
                )}
                {step === 2 && <div className="space-y-6">{field('name', 'Nome completo')}{field('email', 'E-mail', 'email')}{field('birthDate', 'Data de nascimento', 'date')}{field('profession', 'Profissão')}</div>}
                {step === 3 && <div className="space-y-6">{field('currentWeight', 'Peso atual (kg)', 'number', true, 20, 400)}{field('usualWeight', 'Peso habitual (kg)', 'number', true, 20, 400)}{field('height', 'Altura (cm)', 'number', true, 80, 250)}{area('goal', 'Qual é seu objetivo?')}</div>}
                {step === 4 && <div className="space-y-6">{toggle('hasDisease', 'Tenho alguma doença diagnosticada')}{data.hasDisease && tags('diseases', 'Doenças')}{toggle('hasSurgery', 'Já passei por cirurgia')}{data.hasSurgery && area('surgeries', 'Quais cirurgias e quando?')}{toggle('hasFamilyHistory', 'Tenho histórico familiar relevante')}{data.hasFamilyHistory && area('familyHistory', 'Descreva o histórico familiar')}</div>}
                {step === 5 && <div className="space-y-6">{toggle('takesMedication', 'Uso medicamentos')}{data.takesMedication && tags('medications', 'Medicamento e dose')}{toggle('recentExam', 'Tenho exames recentes')}{data.recentExam && upload('exam')}</div>}
                {step === 6 && <div className="space-y-6">{field('alcohol', 'Consumo de álcool e frequência')}{field('smoking', 'Tabagismo e frequência')}{field('sleepHours', 'Horas de sono por noite', 'number', true, 0, 24)}{field('bedtime', 'Horário de dormir', 'time')}{field('wakeTime', 'Horário de acordar', 'time')}</div>}
                {step === 7 && <div className="space-y-6">{toggle('exercises', 'Pratico atividade física atualmente')}{data.exercises && <div className="space-y-6">{field('activity', 'Atividade atual')}{field('frequency', 'Dias por semana', 'number', true, 1, 7)}{field('duration', 'Duração por sessão (minutos)', 'number', true, 1, 600)}</div>}{field('preferredActivity', 'Atividade física de sua preferência')}</div>}
                {step === 8 && <div className="space-y-6">{toggle('hasAllergy', 'Tenho alergia ou intolerância alimentar')}{data.hasAllergy && tags('allergies', 'Alergias e intolerâncias')}{area('foodPreferences', 'Alimentos preferidos e alimentos que não gosta', false)}{toggle('hasRestriction', 'Tenho restrições alimentares')}{data.hasRestriction && area('restrictions', 'Quais restrições?')}</div>}
                {step === 9 && <div className="space-y-6">{field('hunger', 'Fome habitual (0 a 10)', 'number', true, 0, 10)}{field('sweets', 'Consumo e vontade de doces')}{area('foodRoutine', 'Como é sua rotina alimentar? Inclua refeições e horários.')}</div>}
                {step === 10 && (
                  <div className="space-y-6">
                    {toggle('takesSupplement', 'Uso suplementos')}
                    {data.takesSupplement && tags('supplements', 'Suplemento e dose')}
                    <div className="mt-8">
                      <h3 className="text-lg font-bold text-slate-800 mb-2">Fotos de avaliação</h3>
                      <p className="text-sm text-slate-500 mb-4">Opcional: uma foto de frente, uma de lado e uma de costas. Até três fotos, sem filtros.</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {upload('front')}
                        {upload('side')}
                        {upload('back')}
                      </div>
                    </div>
                  </div>
                )}
              </fieldset>
            </section>
          </div>

          {errors.length > 0 && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600">
              <p className="font-medium mb-2">Confira os campos desta etapa:</p>
              <ul className="list-disc list-inside text-sm space-y-1">
                {errors.map((error, index) => <li key={index}>{error}</li>)}
              </ul>
            </div>
          )}
          
          {message && (
            <p className="mt-6 text-sm text-center text-slate-600 font-medium" role="status">{message}</p>
          )}

          <div className="pt-8 mt-6 border-t border-slate-100 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => save(step - 1)}
                disabled={pending || uploadCount > 0}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium transition-all text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <ChevronLeft size={20} />
                Voltar
              </button>
            ) : <div />}

            <button
              type="submit"
              disabled={pending || uploadCount > 0}
              className={`flex items-center gap-2 px-8 py-3 rounded-xl font-semibold shadow-md transition-all active:scale-95 disabled:opacity-50 ${
                step === 10 
                  ? 'bg-slate-900 hover:bg-slate-800 text-white' 
                  : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200'
              }`}
            >
              {pending ? (
                <span className="animate-pulse">Salvando...</span>
              ) : step === 10 ? (
                <>
                  <CheckCircle2 size={20} />
                  Concluir anamnese
                </>
              ) : step === 1 ? (
                <>
                  Começar
                  <ChevronRight size={20} />
                </>
              ) : (
                <>
                  Continuar
                  <ChevronRight size={20} />
                </>
              )}
            </button>
          </div>
          
          <div className="mt-4 text-center">
            <button 
              type="button" 
              disabled={pending || uploadCount > 0} 
              onClick={() => save(step)}
              className="text-sm font-medium text-slate-500 hover:text-blue-600 transition-colors underline-offset-4 hover:underline"
            >
              Salvar rascunho
            </button>
          </div>
        </form>
      </div>
      </div>
    </div>
  )
}
