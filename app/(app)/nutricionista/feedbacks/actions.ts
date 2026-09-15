'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'

export async function completeWeeklyReview(taskId: string): Promise<void> {
  const { user } = await requireClinicalUser('nutritionist')
  if (!z.uuid().safeParse(taskId).success) throw new Error('Revisão inválida.')
  // The RPC checks assignment and status in the same statement as the update.
  const { error } = await createAdminClient().rpc('complete_weekly_review', { p_task_id: taskId, p_nutritionist_id: user.id })
  if (error) throw new Error('Não foi possível concluir esta revisão. Atualize a página e tente novamente.')
  revalidatePath('/nutricionista/feedbacks')
}
