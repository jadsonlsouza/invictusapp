import NutritionistHome from '@/components/nutritionist/home-dashboard'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { cycleKeyFor, reviewStateFor } from '@/lib/domain/feedback-cycle'
import { feedbackSchema } from '@/lib/feedback/schema'

export const dynamic = 'force-dynamic'

export default async function NutritionistPage() {
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const cycle = cycleKeyFor(new Date())

  const [profileResult, patientsResult, tasksResult, feedbacksResult] = await Promise.all([
    supabase.from('profiles').select('full_name').eq('id', user.id).single(),
    supabase.from('patients').select('id, full_name, email, whatsapp').eq('nutritionist_id', user.id).order('full_name'),
    supabase.from('weekly_review_tasks').select('id, patient_id, status').eq('cycle_key', cycle),
    supabase.from('feedbacks').select('patient_id, data, submitted_at, review_revision').eq('cycle_key', cycle),
  ])

  const nutritionistName = profileResult.data?.full_name || 'Nutricionista'
  const totalExpected = patientsResult.data?.length || 0

  const rows = (patientsResult.data ?? []).map(patient => {
    const task = tasksResult.data?.find(item => item.patient_id === patient.id)
    const feedback = feedbacksResult.data?.find(item => item.patient_id === patient.id)
    const review = reviewStateFor(task, feedback?.review_revision)
    const parsed = feedbackSchema.safeParse(feedback?.data)
    
    return { 
      patient, 
      ...review, 
      feedback: parsed.success ? parsed.data : undefined, 
      submittedAt: feedback?.submitted_at 
    }
  })

  const receivedFeedbacks = rows.filter(row => row.status === 'recebido')
  
  // Calcula média de adesão clínica
  let totalAdherence = 0
  let feedbackCount = 0
  rows.forEach(row => {
    if (row.feedback?.adherence !== undefined) {
      totalAdherence += row.feedback.adherence
      feedbackCount++
    }
  })
  const avgAdherence = feedbackCount > 0 ? Math.round(totalAdherence / feedbackCount) : 0

  const metrics = {
    activePatients: totalExpected,
    patientsDiff: 0,
    feedbacksToRead: receivedFeedbacks.length,
    totalExpected,
    avgAdherence,
    adherenceDiff: 0,
    consultations: 0,
  }

  // Prepara fila de feedbacks priorizados (apenas os recebidos)
  const pendingFeedbacks = receivedFeedbacks.map(row => {
    const alerts: string[] = []
    if ((row.feedback?.adherence ?? 100) < 90) alerts.push('Queda de adesão')
    if ((row.feedback?.sleepQuality ?? 10) < 6) alerts.push('Sono ruim')
    if (row.feedback?.newMedication) alerts.push('Nova medicação')
    if (row.feedback?.needsAdjustment) alerts.push('Pediu ajuste')
    
    // Calcula tempo submetido simples
    const subTime = row.submittedAt ? new Date(row.submittedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : ''
    
    const colors = ['bg-blue-600', 'bg-purple-600', 'bg-emerald-600', 'bg-pink-600', 'bg-amber-600']
    const color = colors[row.patient.full_name.length % colors.length]

    return {
      id: row.patient.id,
      patientId: row.patient.id,
      name: row.patient.full_name,
      plan: 'Plano Ativo', // Poderiamos buscar em plans
      submittedAt: `Hoje ${subTime}`,
      adherence: row.feedback?.adherence ?? 100,
      adherenceTrend: 'neutral',
      alerts,
      avatar: row.patient.full_name.substring(0,2).toUpperCase(),
      color
    }
  })

  // Dados mockados ou semi-reais para os gráficos para demonstração
  const clinicEngagementData = [
    { week: 'Sem 1', feedbacks: totalExpected > 0 ? totalExpected : 10, expected: totalExpected > 0 ? totalExpected : 10 },
    { week: 'Sem 2', feedbacks: feedbackCount, expected: totalExpected > 0 ? totalExpected : 10 },
  ];

  const adherenceDistribution = [
    { range: '90-100%', patients: rows.filter(r => (r.feedback?.adherence ?? 0) >= 90).length },
    { range: '70-89%', patients: rows.filter(r => (r.feedback?.adherence ?? 0) >= 70 && (r.feedback?.adherence ?? 0) < 90).length },
    { range: '< 70%', patients: rows.filter(r => r.feedback && (r.feedback?.adherence ?? 0) < 70).length },
  ];

  const allPatients = (patientsResult.data ?? []).map(p => ({
    id: p.id,
    name: p.full_name,
    email: p.email
  }))

  return (
    <NutritionistHome 
      nutritionistName={nutritionistName}
      metrics={metrics}
      patients={allPatients}
      pendingFeedbacks={pendingFeedbacks}
      clinicEngagementData={clinicEngagementData}
      adherenceDistribution={adherenceDistribution}
    />
  )
}
