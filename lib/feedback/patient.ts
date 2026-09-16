import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate } from '@/lib/domain/plans'
import { FeedbackError } from '@/lib/feedback/errors'

export async function requireFeedbackPatient(activePlan = true) {
  const context = await requireClinicalUser('patient')
  const { data: patient, error } = await context.supabase.from('patients').select('id, full_name').eq('profile_id', context.user.id).single()
  if (error || !patient) throw new FeedbackError('O feedback semanal será liberado após a aprovação e ativação do plano.')
  const today = fortalezaDate()
  const { data: plan, error: planError } = await context.supabase.from('plans').select('id').eq('patient_id', patient.id).lte('start_date', today).gte('end_date', today).limit(1).maybeSingle()
  if (planError) throw new FeedbackError('Não foi possível consultar seu plano. Tente novamente.')
  if (activePlan && !plan) throw new FeedbackError('É necessário um plano ativo para enviar feedback. Fale com seu nutricionista para renovar.')
  return { ...context, patient, hasActivePlan: !!plan }
}
