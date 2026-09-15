'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { cycleKeyFor } from '@/lib/domain/feedback-cycle'
import { requireFeedbackPatient } from '@/lib/feedback/patient'
import { feedbackMediaKind, feedbackPath, feedbackSchema, feedbackUploadSchema } from '@/lib/feedback/schema'
import { createAdminClient } from '@/lib/supabase/admin'
import { matchesFileSignature } from '@/lib/anamnese/media'
import { FeedbackError } from '@/lib/feedback/errors'

async function verifiedFile(patientId: string, kind: string, path: string, cycle: string) {
  if (!path.startsWith(`${patientId}/feedback/${cycle}/${kind}-`)) throw new FeedbackError('Arquivo inválido para este paciente e semana.')
  const { data: file, error } = await createAdminClient().storage.from('clinical-media').download(path)
  if (error || !file) throw new FeedbackError('O envio da imagem não terminou. Selecione o arquivo novamente.')
  const valid = feedbackUploadSchema.safeParse({ kind, mime: file.type, size: file.size })
  if (!valid.success || !matchesFileSignature(file.type, new Uint8Array(await file.slice(0, 12).arrayBuffer()))) throw new FeedbackError('O conteúdo da imagem não corresponde ao formato permitido.')
  return { kind: valid.data.kind, path, mime: valid.data.mime, size_bytes: file.size }
}

export async function requestFeedbackUpload(input: unknown) {
  const { patient } = await requireFeedbackPatient()
  const parsed = feedbackUploadSchema.safeParse(input)
  if (!parsed.success) throw new Error('Envie JPEG, PNG ou WebP de até 10 MB.')
  const { kind, mime } = parsed.data
  const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime]
  const path = `${patient.id}/feedback/${cycleKeyFor(new Date())}/${kind}-${crypto.randomUUID()}.${extension}`
  const { data, error } = await createAdminClient().storage.from('clinical-media').createSignedUploadUrl(path)
  if (error || !data) throw new Error('Não foi possível preparar o envio. Tente novamente.')
  return { path, token: data.token }
}

export async function confirmFeedbackUpload(input: unknown) {
  const { patient } = await requireFeedbackPatient()
  const parsed = z.object({ kind: feedbackMediaKind, path: feedbackPath }).safeParse(input)
  if (!parsed.success) throw new Error('Arquivo inválido.')
  return verifiedFile(patient.id, parsed.data.kind, parsed.data.path, cycleKeyFor(new Date()))
}

export async function submitFeedback(input: unknown): Promise<void> {
  const { patient } = await requireFeedbackPatient()
  const parsed = z.object({ data: feedbackSchema, cycleKey: z.string(), replaceExisting: z.boolean().default(false) }).safeParse(input)
  if (!parsed.success) throw new FeedbackError('Revise os campos obrigatórios nas oito etapas.')
  const cycle = cycleKeyFor(new Date())
  if (parsed.data.cycleKey !== cycle) throw new FeedbackError('A semana mudou. Reabra o formulário para enviar no ciclo atual.')
  const { data, replaceExisting } = parsed.data
  const media = await Promise.all(data.media.map(file => verifiedFile(patient.id, file.kind, file.path, cycle)))
  const canonicalData = { ...data, media: media.map(({ kind, mime, path }) => ({ kind, mime, path })) }
  const { error } = await createAdminClient().rpc('submit_weekly_feedback', { p_patient_id: patient.id, p_data: canonicalData, p_media: media, p_cycle: cycle, p_replace: replaceExisting })
  if (error) {
    if (error.message === 'FEEDBACK_EXISTS') throw new FeedbackError('Já existe um feedback nesta semana. Confirme a substituição para continuar.', true)
    if (error.message === 'ACTIVE_PLAN_REQUIRED') throw new FeedbackError('É necessário um plano ativo para enviar feedback.')
    if (error.message === 'CYCLE_CHANGED') throw new FeedbackError('A semana mudou. Reabra o formulário para enviar no ciclo atual.')
    throw new FeedbackError('Não foi possível enviar. Suas respostas continuam nesta tela; tente novamente.')
  }
  revalidatePath('/paciente/feedback')
  revalidatePath('/paciente')
  revalidatePath('/nutricionista/feedbacks')
}

/** Expected errors are serializable data: Next.js hides thrown server errors in production. */
export async function submitFeedbackAction(input: unknown) {
  try {
    await submitFeedback(input)
    return { ok: true as const }
  } catch (cause) {
    const expected = cause instanceof FeedbackError
    return { ok: false as const,
      error: expected ? cause.message : 'Não foi possível enviar. Suas respostas continuam nesta tela; tente novamente.',
      requiresReplacement: expected && cause.requiresReplacement,
    }
  }
}
