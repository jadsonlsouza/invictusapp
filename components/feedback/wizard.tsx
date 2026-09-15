'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, useTransition } from 'react'
import { submitFeedbackAction } from '@/app/(app)/paciente/feedback/actions'
import { feedbackSchema, validateFeedbackStep, type FeedbackData, type FeedbackMediaKind } from '@/lib/feedback/schema'
import { FeedbackUpload } from './upload'

const steps = ['Peso em jejum', 'Adesão ao plano', 'Sono', 'Apetite e refeições', 'Água e intestino', 'Treino e cardio', 'Ajustes e relato', 'Fotos e envio']
const descriptions = ['Registre sua medida atual, de preferência nas mesmas condições da semana anterior.', 'Conte como foi seguir o plano ao longo da semana.', 'Pense no seu descanso e em como você acordou nos últimos dias.', 'Observe sua fome e os momentos em que ela aparece.', 'Conte como está sua hidratação e o funcionamento do intestino.', 'Considere os treinos e as sessões de cardio desta semana.', 'Compartilhe mudanças e o que precisa de atenção do seu nutricionista.', 'Confira as imagens e finalize seu acompanhamento desta semana.']

export function FeedbackWizard({ cycleKey, existing }: { cycleKey: string; existing?: FeedbackData }) {
  const [data, setData] = useState<Partial<FeedbackData>>(existing ?? { newMedication: false, needsAdjustment: false, cardioDays: 0, media: [] })
  const [step, setStep] = useState(1)
  const [error, setError] = useState('')
  const [replaceExisting, setReplaceExisting] = useState(false)
  const [needsConfirmation, setNeedsConfirmation] = useState(!!existing)
  const [uploading, setUploading] = useState<Set<FeedbackMediaKind>>(new Set())
  const [sent, setSent] = useState(false)
  const [pending, startTransition] = useTransition()
  const heading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(step)
  useEffect(() => {
    if (previousStep.current !== step) heading.current?.focus()
    previousStep.current = step
  }, [step])
  const update = (key: keyof FeedbackData, value: unknown) => setData(current => ({ ...current, [key]: value }))
  const number = (key: keyof FeedbackData, label: string, min: number, max: number, increment = 1) => {
    const value = data[key] as number | undefined
    const adjust = (direction: number) => update(key, Math.min(max, Math.max(min, Math.round(((value ?? min) + direction * increment) * 10) / 10)))
    return <div className="feedback-number"><label htmlFor={`feedback-${key}`}>{label}</label><div className="number-controls">
      <button type="button" className="quiet-button" aria-label={`Diminuir ${label}`} disabled={value === undefined || value <= min} onClick={() => adjust(-1)}>−</button>
      <input id={`feedback-${key}`} type="number" inputMode={increment < 1 ? 'decimal' : 'numeric'} min={min} max={max} step={increment} value={value ?? ''} onChange={event => update(key, event.target.value === '' ? undefined : event.target.valueAsNumber)} />
      <button type="button" className="quiet-button" aria-label={`Aumentar ${label}`} disabled={value !== undefined && value >= max} onClick={() => value === undefined ? update(key, min) : adjust(1)}>+</button>
    </div></div>
  }
  const text = (key: keyof FeedbackData, label: string) => <label>{label}<textarea rows={3} maxLength={5000} value={data[key] as string ?? ''} onChange={event => update(key, event.target.value)} /></label>
  const toggle = (key: 'newMedication' | 'needsAdjustment', label: string) => <label className="clinical-toggle"><input type="checkbox" checked={!!data[key]} onChange={event => update(key, event.target.checked)} />{label}</label>
  if (sent) return <section aria-live="polite"><h2>Feedback enviado</h2><p>Seu nutricionista recebeu o feedback da semana {cycleKey}. O envio foi registrado com a data e o horário atuais.</p><Link href="/paciente">Voltar ao painel</Link></section>

  return <form className="clinical-form feedback-wizard" noValidate onSubmit={event => {
    event.preventDefault()
    if (pending || uploading.size) return
    const valid = step === 8 ? feedbackSchema.safeParse(data) : validateFeedbackStep(data, step)
    if (!valid.success) { setError(valid.error.issues[0]?.message ?? 'Confira os campos desta etapa.'); return }
    setError('')
    if (step < 8) { setStep(step + 1); return }
    if (needsConfirmation && !replaceExisting) { setError('Confirme a substituição ou mantenha o feedback existente.'); return }
    startTransition(async () => {
      try {
        const result = await submitFeedbackAction({ data, cycleKey, replaceExisting })
        if (result.ok) setSent(true)
        else { setError(result.error); if (result.requiresReplacement) setNeedsConfirmation(true) }
      }
      catch {
        setError('Não foi possível enviar. Suas respostas continuam nesta tela; tente novamente.')
      }
    })
  }}>
    <div className="feedback-intro"><p className="clinical-hint">Terça-feira é o dia de referência. Você pode enviar antecipadamente em qualquer dia desta semana.</p><span className="cycle-badge">Semana {cycleKey}</span></div>
    {existing && <p className="feedback-notice">Você já enviou neste ciclo. As respostas atuais foram carregadas; o envio anterior será mantido até você confirmar a substituição.</p>}
    <div className="feedback-progress"><div className="step-label"><span>Etapa {step} de 8</span><span>{Math.round((step - 1) / 8 * 100)}%</span></div>
      <progress aria-label="Progresso do feedback" aria-valuetext={`${step - 1} de 8 etapas concluídas`} value={step - 1} max={8} />
      <ol className="feedback-steps" aria-label="Etapas do feedback">{steps.map((label, index) => <li key={label} aria-current={index + 1 === step ? 'step' : undefined} data-complete={index + 1 < step}><span aria-hidden="true">{index + 1 < step ? '✓' : index + 1}</span><span>{label}</span></li>)}</ol>
    </div>
    <div className="feedback-step-heading"><p className="clinical-kicker">SEU ACOMPANHAMENTO</p><h2 id="feedback-step-title" ref={heading} tabIndex={-1}>{steps[step - 1]}</h2><p className="clinical-hint" id="feedback-step-description">{descriptions[step - 1]}</p></div>
    <fieldset className="wizard-fields" aria-labelledby="feedback-step-title" aria-describedby="feedback-step-description" disabled={pending}>
      {step === 1 && number('fastingWeight', 'Peso em jejum (kg)', 20, 400, 0.1)}
      {step === 2 && <>{number('adherence', 'Adesão ao plano (%)', 0, 100)}{data.adherence !== undefined && data.adherence < 100 && text('adherenceReason', 'O que dificultou seguir o plano?')}</>}
      {step === 3 && <>{number('sleepHours', 'Horas de sono por noite', 0, 24, 0.5)}{number('sleepQuality', 'Qualidade do sono (0 a 10)', 0, 10)}</>}
      {step === 4 && <>{number('appetite', 'Apetite (0 a 10)', 0, 10)}{text('mostHungryMeal', 'Refeição com mais fome')}{text('leastHungryMeal', 'Refeição com menos fome')}</>}
      {step === 5 && <>{number('waterLiters', 'Água por dia (litros)', 0, 10, 0.5)}<small className="clinical-hint">Use intervalos de 0,5 litro: 1; 1,5; 2; 2,5…</small>{text('bowelFrequency', 'Frequência intestinal')}</>}
      {step === 6 && <>{number('trainingPerformance', 'Rendimento no treino (0 a 10)', 0, 10)}{number('cardioDays', 'Dias de cardio nesta semana', 0, 7)}{(data.cardioDays ?? 0) > 0 && number('cardioMinutes', 'Minutos por sessão de cardio', 1, 600)}</>}
      {step === 7 && <>{toggle('newMedication', 'Comecei uma medicação nova')}{data.newMedication && text('medicationDetails', 'Qual medicação e dose?')}{toggle('needsAdjustment', 'Preciso de um ajuste no plano')}{data.needsAdjustment && text('adjustmentDetails', 'Qual ajuste você precisa?')}{text('notes', 'Relato livre (opcional)')}</>}
      {step === 8 && <>
        <p className="clinical-hint">Fotos sem filtros ajudam a acompanhar sua evolução. As imagens são privadas e acessíveis a você e ao seu nutricionista.</p>
        <div className="photo-grid">{(['front', 'side', 'back', 'diary'] as const).map(kind => <FeedbackUpload key={kind} kind={kind} file={data.media?.find(file => file.kind === kind)} onUploaded={file => setData(current => ({ ...current, media: [...(current.media ?? []).filter(item => item.kind !== kind), file] }))} onPending={active => setUploading(current => { const next = new Set(current); if (active) next.add(kind); else next.delete(kind); return next })} />)}</div>
        {needsConfirmation && <div className="feedback-notice"><label className="clinical-toggle"><input type="checkbox" checked={replaceExisting} onChange={event => setReplaceExisting(event.target.checked)} />Confirmo substituir o feedback desta semana</label><p>O registro e as imagens anteriores deste ciclo serão substituídos. A revisão voltará para recebido.</p><Link href="/paciente">Manter feedback existente e sair</Link></div>}
      </>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    <footer className="feedback-footer"><p className="clinical-hint">{step < 8 ? `Próxima etapa: ${steps[step]}` : 'Tudo pronto? Envie para seu nutricionista.'}</p><div className="wizard-actions">{step > 1 && <button className="quiet-button" type="button" disabled={pending || uploading.size > 0} onClick={() => { setStep(step - 1); setError('') }}>Voltar</button>}<button type="submit" disabled={pending || uploading.size > 0}>{pending ? 'Enviando…' : step === 8 ? 'Enviar feedback' : 'Continuar'}</button></div></footer>
  </form>
}
