import { notFound } from 'next/navigation'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate, planStatus } from '@/lib/domain/plans'
import { displayDate } from '@/lib/insights/metrics'
import { currentPlan } from '@/lib/insights/patients'
import PatientDashboard from '@/components/nutritionist/patient-dashboard'
import { feedbackSchema } from '@/lib/feedback/schema'
import type { PhotoSet } from '@/components/nutritionist/patient-photo-comparison'
import type { CalendarFeedbackItem } from '@/components/nutritionist/patient-feedback-calendar'

export default async function PatientRecordPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase, user } = await requireClinicalUser('nutritionist')
  
  const { data: patient, error: patientError } = await supabase.from('patients').select('id, full_name, email, whatsapp').eq('id', id).eq('nutritionist_id', user.id).maybeSingle()
  if (patientError) throw new Error('Não foi possível carregar o prontuário.')
  if (!patient) notFound()

  const [intakeResult, plansResult, intakeMediaResult] = await Promise.all([
    supabase.from('anamneses').select('data, completed_at').eq('patient_id', id).maybeSingle(),
    supabase.from('plans').select('id, start_date, end_date, duration_months').eq('patient_id', id).order('start_date'),
    supabase.from('anamnese_media').select('kind, path').eq('patient_id', id).neq('kind', 'exam'),
  ])
  if ([intakeResult, plansResult, intakeMediaResult].some(result => result.error)) {
    throw new Error('Não foi possível carregar os registros clínicos.')
  }

  const feedbackMedia: { feedback_id: string; kind: string; path: string }[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('feedback_media').select('feedback_id, kind, path').eq('patient_id', id).order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar as mídias dos feedbacks.')
    feedbackMedia.push(...(data || []))
    if (!data || data.length < 500) break
  }

  const rawFeedbacks: any[] = []
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from('feedbacks').select('id, cycle_key, data, submitted_at').eq('patient_id', id).order('submitted_at').order('id').range(offset, offset + 499)
    if (error) throw new Error('Não foi possível carregar os feedbacks.')
    rawFeedbacks.push(...(data || []))
    if (!data || data.length < 500) break
  }

  const today = fortalezaDate()
  const plans = plansResult.data ?? []
  const plan = currentPlan(plans, today)
  
  const intake = (Array.isArray(intakeResult.data) ? intakeResult.data[0] : intakeResult.data) as { data?: Record<string, unknown>; completed_at?: string | null } | null
  const intakeData = (intake?.data || {}) as Record<string, unknown>
  const goal = typeof intakeData.goal === 'string' ? intakeData.goal : ''
  const displayEndDate = plan ? displayDate(plan.end_date) : ''
  const planInfo = plan ? `Até ${displayEndDate} · ${Math.max(0, planStatus(plan.end_date, today).daysRemaining)} dias restantes` : 'Sem plano ativo'

  // Helper to sign media URLs
  async function sign(files: { kind: string; path: string }[]) {
    const signed = await Promise.all(files.map(async file => {
      const { data } = await supabase.storage.from('clinical-media').createSignedUrl(file.path, 3600)
      return data ? { kind: file.kind, url: data.signedUrl } : null
    }))
    return signed.filter((file): file is { kind: string; url: string } => file !== null)
  }

  // Sign intake photos
  const intakePhotos = await sign(intake?.completed_at ? (intakeMediaResult.data || []) : [])

  // Process feedbacks with signed media
  const calendarFeedbacks: CalendarFeedbackItem[] = []
  for (const fb of rawFeedbacks) {
    const matchingMedia = feedbackMedia.filter(m => m.feedback_id === fb.id)
    // Also include media from fb.data if feedback_media is empty
    const dataMedia = fb.data?.media && Array.isArray(fb.data.media) ? fb.data.media : []
    const mediaToSign = matchingMedia.length > 0 ? matchingMedia : dataMedia
    const signedMedia = await sign(mediaToSign)

    calendarFeedbacks.push({
      id: fb.id,
      cycle_key: fb.cycle_key,
      submitted_at: fb.submitted_at,
      data: fb.data || {},
      media: signedMedia
    })
  }

  // Build photo sets for comparison
  const photoSets: PhotoSet[] = []
  if (intakePhotos.length > 0) {
    photoSets.push({
      id: 'intake',
      label: 'Anamnese inicial',
      date: intake?.completed_at ? displayDate(fortalezaDate(new Date(intake.completed_at))) : undefined,
      photos: intakePhotos
    })
  }

  for (const fb of calendarFeedbacks) {
    const nonDiaryPhotos = (fb.media || []).filter(m => m.kind !== 'diary')
    if (nonDiaryPhotos.length > 0) {
      photoSets.push({
        id: fb.id,
        label: `Feedback ${fb.cycle_key}`,
        date: displayDate(fortalezaDate(new Date(fb.submitted_at))),
        photos: nonDiaryPhotos
      })
    }
  }

  const firstPhotoSet = photoSets.length > 0 ? photoSets[0] : null
  const latestPhotoSet = photoSets.length > 1 ? photoSets[photoSets.length - 1] : (photoSets[0] || null)

  // Parse feedbacks for evolution charts
  const parsedFeedbacks = rawFeedbacks.map(f => ({ ...f, parsed: feedbackSchema.safeParse(f.data) })).filter(f => f.parsed.success).map(f => ({ cycle: f.cycle_key, date: f.submitted_at, data: f.parsed.data }))
  
  const evolutionData = parsedFeedbacks.map((f, i) => {
    let bowelNum = 1
    if (f.data.bowelFrequency.includes('Menos')) bowelNum = 0
    else if (f.data.bowelFrequency.includes('2x')) bowelNum = 2
    else if (f.data.bowelFrequency.includes('3x')) bowelNum = 3

    return {
      week: f.cycle.split('-')[1] || `Sem ${i+1}`,
      weight: f.data.fastingWeight,
      adherence: f.data.adherence,
      sleep: f.data.sleepQuality,
      workout: f.data.trainingPerformance,
      water: f.data.waterLiters,
      appetite: f.data.appetite,
      bowel: bowelNum,
      cardio: f.data.cardioDays * (f.data.cardioMinutes || 0)
    }
  })

  // Hunger pattern
  const meals = ['Café da Manhã', 'Lanche da Manhã', 'Almoço', 'Lanche da Tarde', 'Jantar', 'Ceia']
  const hungerPatternData = meals.map(meal => {
    const maisFome = parsedFeedbacks.filter(f => f.data.mostHungryMeal === meal).length
    const menosFome = parsedFeedbacks.filter(f => f.data.leastHungryMeal === meal).length
    const total = Math.max(1, maisFome + menosFome)
    return {
      meal: meal.split(' ')[0],
      maisFome: Math.round((maisFome / total) * 100),
      menosFome: Math.round((menosFome / total) * 100)
    }
  })

  const latestFeedback = parsedFeedbacks.length > 0 ? parsedFeedbacks[parsedFeedbacks.length - 1].data : null
  const latestPhotos = calendarFeedbacks.length > 0 ? (calendarFeedbacks[calendarFeedbacks.length - 1].media || []) : []

  const initialWeight = intakeData.currentWeight ? Number(intakeData.currentWeight) : (evolutionData.length > 0 ? evolutionData[0].weight : 0)
  const currentWeight = latestFeedback ? latestFeedback.fastingWeight : initialWeight
  const weightLost = initialWeight && currentWeight ? (currentWeight - initialWeight).toFixed(1) : '0.0'
  
  let avgAdherence = 100
  let avgCardio = 0
  if (parsedFeedbacks.length > 0) {
    avgAdherence = Math.round(parsedFeedbacks.reduce((acc, f) => acc + f.data.adherence, 0) / parsedFeedbacks.length)
    avgCardio = Math.round(parsedFeedbacks.reduce((acc, f) => acc + (f.data.cardioDays * (f.data.cardioMinutes || 0)), 0) / parsedFeedbacks.length)
  }

  const alerts = []
  if (latestFeedback) {
    if (latestFeedback.needsAdjustment) alerts.push({ type: 'adjustment', title: 'Solicitação de Ajuste', description: latestFeedback.adjustmentDetails })
    if (latestFeedback.newMedication) alerts.push({ type: 'medication', title: 'Novo Medicamento', description: latestFeedback.medicationDetails })
  }

  return <PatientDashboard 
    patientName={patient.full_name}
    patientInitials={patient.full_name.substring(0, 2).toUpperCase()}
    patientId={id}
    planInfo={planInfo}
    goal={goal}
    evolutionData={evolutionData}
    hungerPatternData={hungerPatternData}
    metrics={{
      weightLost: `${weightLost} kg`,
      currentWeight: `${currentWeight} kg`,
      avgAdherence: `${avgAdherence}%`,
      avgCardio: `${avgCardio} min`,
      currentWater: latestFeedback ? `${latestFeedback.waterLiters} L` : '-'
    }}
    calendarFeedbacks={calendarFeedbacks}
    photoSets={photoSets}
    firstPhotoSet={firstPhotoSet}
    latestPhotoSet={latestPhotoSet}
    today={today}
    latestFeedback={latestFeedback}
    latestPhotos={latestPhotos}
    alerts={alerts}
  />
}
