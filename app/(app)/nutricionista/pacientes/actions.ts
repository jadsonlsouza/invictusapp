'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'
import { calculatePlanEnd } from '@/lib/domain/plans'

const planInput = z.object({ start: z.iso.date(), months: z.number().int().min(1).max(120) })
const patientInput = planInput.extend({ name: z.string().trim().min(2).max(200), email: z.email().transform(value => value.trim().toLowerCase()), whatsapp: z.string().transform(value => value.replace(/\D/g, '')).pipe(z.string().min(10).max(15)) })

export async function createPatient(input: unknown): Promise<{ patientId: string }> {
  const { user } = await requireClinicalUser('nutritionist')
  const parsed = patientInput.safeParse(input)
  if (!parsed.success) throw new Error('Confira nome, e-mail, WhatsApp e os dados do plano.')
  const data = parsed.data
  calculatePlanEnd(data.start, data.months)
  const admin = createAdminClient()
  const { data: account, error } = await admin.auth.admin.createUser({ email: data.email, password: 'teaminvictus', email_confirm: true, app_metadata: { role: 'patient' }, user_metadata: { full_name: data.name } })
  if (error || !account.user) throw new Error('Não foi possível criar a conta. Confira se o e-mail já está cadastrado.')
  const { data: patientId, error: insertError } = await admin.rpc('onboard_patient', { p_profile_id: account.user.id, p_nutritionist_id: user.id, p_name: data.name, p_email: data.email, p_whatsapp: data.whatsapp, p_start: data.start, p_months: data.months })
  if (insertError) {
    // Only the just-created account is rolled back; the RPC is transactional.
    await admin.auth.admin.deleteUser(account.user.id)
    throw new Error('Não foi possível salvar o cadastro. Tente novamente.')
  }
  revalidatePath('/nutricionista')
  return { patientId: String(patientId) }
}

export async function renewPlan(input: unknown): Promise<void> {
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const parsed = planInput.extend({ 
    patientId: z.uuid(), 
    previousPlanId: z.uuid(),
    billingReference: z.string().optional()
  }).safeParse(input)
  if (!parsed.success) throw new Error('Confira as datas e a duração do plano.')
  const { patientId, previousPlanId, start, months, billingReference } = parsed.data
  const { data: patient } = await supabase.from('patients').select('id').eq('id', patientId).eq('nutritionist_id', user.id).single()
  if (!patient) throw new Error('Paciente não encontrado.')
  const { error } = await supabase.from('plans').insert({ 
    patient_id: patientId, 
    previous_plan_id: previousPlanId, 
    start_date: start, 
    duration_months: months, 
    end_date: calculatePlanEnd(start, months),
    billing_reference: billingReference || null
  })
  if (error) throw new Error('Não foi possível renovar. Atualize a página e confira se este plano já foi renovado.')
  revalidatePath('/nutricionista')
  revalidatePath('/nutricionista/planos')
  revalidatePath(`/nutricionista/pacientes/${patientId}/plano`)
  revalidatePath(`/nutricionista/pacientes/${patientId}`)
}
