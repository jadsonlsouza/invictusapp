'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'

const requestIdSchema = z.uuid()

export async function approveAccessRequest(requestId: string): Promise<{ patientId: string }> {
  const { user } = await requireClinicalUser('nutritionist')
  const parsed = requestIdSchema.safeParse(requestId)
  if (!parsed.success) throw new Error('Solicitação inválida.')

  const { data, error } = await createAdminClient().rpc('approve_access_request', {
    p_request_id: parsed.data,
    p_nutritionist_id: user.id,
  })
  if (error || !data) throw new Error('Não foi possível aprovar esta solicitação.')

  revalidatePath('/nutricionista')
  revalidatePath('/nutricionista/solicitacoes')
  revalidatePath('/nutricionista/pacientes')
  return { patientId: String(data) }
}

export async function rejectAccessRequest(requestId: string): Promise<void> {
  const { user } = await requireClinicalUser('nutritionist')
  const parsed = requestIdSchema.safeParse(requestId)
  if (!parsed.success) throw new Error('Solicitação inválida.')

  const { error } = await createAdminClient().rpc('reject_access_request', {
    p_request_id: parsed.data,
    p_nutritionist_id: user.id,
  })
  if (error) throw new Error('Não foi possível recusar esta solicitação.')

  revalidatePath('/nutricionista')
  revalidatePath('/nutricionista/solicitacoes')
}
