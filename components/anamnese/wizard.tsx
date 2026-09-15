'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { anamneseSchema, validateAnamneseStep, type AnamneseDraft, type MediaKind } from '@/lib/anamnese/schema'
import { saveAnamneseDraft, submitAnamnese } from '@/app/(app)/anamnese/actions'
import { PrivateUpload } from '@/components/media/private-upload'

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
  return <div className="tag-field"><label>{label}<input value={entry} maxLength={200} onChange={event => setEntry(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ',') { event.preventDefault(); add() } }} /></label><button type="button" onClick={add}>Adicionar</button><ul className="tag-list">{value.map(tag => <li key={tag}><span>{tag}</span><button type="button" aria-label={`Remover ${tag}`} onClick={() => onChange(value.filter(item => item !== tag))}>×</button></li>)}</ul></div>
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
  const field = (key: keyof AnamneseDraft, label: string, type = 'text', required = true, min?: number, max?: number) => <label key={key}>{label}<input name={key} type={type} required={required} min={min} max={max} step={type === 'number' ? 'any' : undefined} inputMode={type === 'number' ? 'decimal' : type === 'email' ? 'email' : undefined} value={String(data[key] ?? '')} onChange={event => set(key, type === 'number' ? event.target.value === '' ? undefined : Number(event.target.value) : event.target.value)} /></label>
  const area = (key: keyof AnamneseDraft, label: string, required = true) => <label key={key}>{label}<textarea name={key} required={required} rows={4} maxLength={5000} value={String(data[key] ?? '')} onChange={event => set(key, event.target.value)} /></label>
  const toggle = (key: keyof AnamneseDraft, label: string) => <label className="clinical-toggle"><input type="checkbox" checked={!!data[key]} onChange={event => {
    const checked = event.target.checked
    setData(previous => ({ ...previous, [key]: checked, ...(key === 'recentExam' && !checked ? { examPath: undefined, examMime: undefined } : {}), ...(key === 'exercises' && !checked ? { activity: '', frequency: undefined, duration: undefined } : {}) }))
  }} />{label}</label>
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
  return <main className="clinical-shell"><section className="clinical-card intake-card"><p className="clinical-kicker">INVICTUS / SEU PONTO DE PARTIDA</p><div className="step-label"><span>Etapa {step} de 10</span><span>{Math.round(step * 10)}%</span></div><progress max={10} value={step} aria-label="Progresso da anamnese" /><h1>{steps[step - 1]}</h1><form className="clinical-form" onSubmit={event => { event.preventDefault(); save(Math.min(10, step + 1), step === 10) }}>
    <fieldset disabled={pending || uploadCount > 0} className="wizard-fields">
      {step === 1 && <><p>Vamos conhecer sua rotina, sua saúde e seus objetivos para iniciar seu acompanhamento.</p><p className="clinical-hint">São dez etapas. Seu progresso é salvo ao continuar ou ao tocar em Salvar rascunho. Exames e fotos são opcionais e ficam privados para você e seu nutricionista.</p><p>Conclua a anamnese para liberar seu painel.</p></>}
      {step === 2 && <>{field('name', 'Nome completo')}{field('email', 'E-mail', 'email')}{field('birthDate', 'Data de nascimento', 'date')}{field('profession', 'Profissão')}</>}
      {step === 3 && <>{field('currentWeight', 'Peso atual (kg)', 'number', true, 20, 400)}{field('usualWeight', 'Peso habitual (kg)', 'number', true, 20, 400)}{field('height', 'Altura (cm)', 'number', true, 80, 250)}{area('goal', 'Qual é seu objetivo?')}</>}
      {step === 4 && <>{toggle('hasDisease', 'Tenho alguma doença diagnosticada')}{data.hasDisease && tags('diseases', 'Doenças')}{toggle('hasSurgery', 'Já passei por cirurgia')}{data.hasSurgery && area('surgeries', 'Quais cirurgias e quando?')}{toggle('hasFamilyHistory', 'Tenho histórico familiar relevante')}{data.hasFamilyHistory && area('familyHistory', 'Descreva o histórico familiar')}</>}
      {step === 5 && <>{toggle('takesMedication', 'Uso medicamentos')}{data.takesMedication && tags('medications', 'Medicamento e dose')}{toggle('recentExam', 'Tenho exames recentes')}{data.recentExam && upload('exam')}</>}
      {step === 6 && <>{field('alcohol', 'Consumo de álcool e frequência')}{field('smoking', 'Tabagismo e frequência')}{field('sleepHours', 'Horas de sono por noite', 'number', true, 0, 24)}{field('bedtime', 'Horário de dormir', 'time')}{field('wakeTime', 'Horário de acordar', 'time')}</>}
      {step === 7 && <>{toggle('exercises', 'Pratico atividade física atualmente')}{data.exercises && <>{field('activity', 'Atividade atual')}{field('frequency', 'Dias por semana', 'number', true, 1, 7)}{field('duration', 'Duração por sessão (minutos)', 'number', true, 1, 600)}</>}{field('preferredActivity', 'Atividade física de sua preferência')}</>}
      {step === 8 && <>{toggle('hasAllergy', 'Tenho alergia ou intolerância alimentar')}{data.hasAllergy && tags('allergies', 'Alergias e intolerâncias')}{area('foodPreferences', 'Alimentos preferidos e alimentos que não gosta', false)}{toggle('hasRestriction', 'Tenho restrições alimentares')}{data.hasRestriction && area('restrictions', 'Quais restrições?')}</>}
      {step === 9 && <>{field('hunger', 'Fome habitual (0 a 10)', 'number', true, 0, 10)}{field('sweets', 'Consumo e vontade de doces')}{area('foodRoutine', 'Como é sua rotina alimentar? Inclua refeições e horários.')}</>}
      {step === 10 && <>{toggle('takesSupplement', 'Uso suplementos')}{data.takesSupplement && tags('supplements', 'Suplemento e dose')}<h2>Fotos de avaliação</h2><p className="clinical-hint">Opcional: uma foto de frente, uma de lado e uma de costas. Até três fotos, sem filtros.</p><div className="photo-grid">{upload('front')}{upload('side')}{upload('back')}</div></>}
    </fieldset>
    {errors.length > 0 && <div role="alert"><p>Confira os campos desta etapa:</p><ul>{errors.map((error, index) => <li key={index}>{error}</li>)}</ul></div>}
    {message && <p role="status">{message}</p>}
    <div className="wizard-actions">{step > 1 && <button type="button" className="quiet-button" disabled={pending || uploadCount > 0} onClick={() => save(step - 1)}>Voltar</button>}<button type="submit" disabled={pending || uploadCount > 0}>{pending ? 'Salvando…' : step === 10 ? 'Concluir anamnese' : step === 1 ? 'Começar' : 'Continuar'}</button></div>
    <button type="button" className="quiet-button" disabled={pending || uploadCount > 0} onClick={() => save(step)}>Salvar rascunho</button>
  </form></section></main>
}
