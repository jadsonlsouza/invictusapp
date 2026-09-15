'use server'

import { z } from 'zod'
import { revalidatePath } from 'next/cache'
import { anamneseSchema, draftSchema, mediaKind, mediaPath, uploadSchema } from '@/lib/anamnese/schema'
import { requireIntakePatient } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'
import { matchesFileSignature } from '@/lib/anamnese/media'

export async function saveAnamneseDraft(input: unknown, step: number): Promise<void> {
  const { patient } = await requireIntakePatient()
  const parsed = draftSchema.safeParse(input)
  if (!parsed.success || !Number.isInteger(step) || step < 1 || step > 10) throw new Error('Confira os campos antes de salvar.')
  const { error, data } = await createAdminClient().from('anamneses').update({ data: parsed.data, current_step: step, updated_at: new Date().toISOString() }).eq('patient_id', patient.id).is('completed_at', null).select('id').single()
  if (error || !data) throw new Error('Não foi possível salvar. Suas respostas continuam nesta tela; tente novamente.')
}

export async function requestIntakeUpload(input: unknown) {
  const { patient } = await requireIntakePatient()
  const parsed = uploadSchema.safeParse(input)
  if (!parsed.success) throw new Error('Use PDF para exames ou JPEG, PNG ou WebP para fotos, até 10 MB.')
  const { kind, mime } = parsed.data
  const extension = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[mime]
  const path = `${patient.id}/anamnese/${kind}-${crypto.randomUUID()}.${extension}`
  const { data, error } = await createAdminClient().storage.from('clinical-media').createSignedUploadUrl(path)
  if (error || !data) throw new Error('Não foi possível preparar o envio. Tente novamente.')
  return { path, token: data.token }
}

export async function confirmIntakeUpload(input: unknown) {
  const { patient } = await requireIntakePatient()
  const parsed = z.object({ kind: mediaKind, path: mediaPath }).safeParse(input)
  if (!parsed.success || !parsed.data.path.startsWith(`${patient.id}/anamnese/${parsed.data.kind}-`)) throw new Error('Arquivo inválido.')
  const { path, kind } = parsed.data
  const admin = createAdminClient()
  const { data: file, error } = await admin.storage.from('clinical-media').download(path)
  if (error || !file) throw new Error('O envio não terminou. Tente novamente.')
  const checked = uploadSchema.safeParse({ kind, mime: file.type, size: file.size })
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const signatureValid = matchesFileSignature(file.type, bytes)
  if (!checked.success || !signatureValid) throw new Error('O conteúdo do arquivo não corresponde ao formato permitido.')
  const { error: saveError } = await admin.from('anamnese_media').upsert({ patient_id: patient.id, kind, path, mime: file.type, size_bytes: file.size }, { onConflict: 'patient_id,kind' })
  if (saveError) throw new Error('Não foi possível vincular o arquivo. Tente novamente.')
  return { path, mime: file.type }
}

export async function submitAnamnese(input: unknown): Promise<void> {
  const { patient, supabase } = await requireIntakePatient()
  const parsed = anamneseSchema.safeParse(input)
  if (!parsed.success) throw new Error('Revise os campos obrigatórios nas dez etapas.')
  const data = parsed.data
  const expected = [...data.photos.map(photo => ({ path: photo.path, kind: photo.view })), ...(data.examPath ? [{ path: data.examPath, kind: 'exam' }] : [])]
  if (expected.length) {
    const { data: media, error } = await supabase.from('anamnese_media').select('path, kind').eq('patient_id', patient.id)
    if (error || expected.some(file => !file.path.startsWith(`${patient.id}/anamnese/`) || !media?.some(row => row.path === file.path && row.kind === file.kind))) throw new Error('Aguarde todos os arquivos terminarem de enviar e tente novamente.')
  }
  const { error } = await createAdminClient().rpc('complete_anamnese', { p_patient_id: patient.id, p_data: data })
  if (error) throw new Error('Não foi possível concluir. Tente novamente.')
  revalidatePath('/', 'layout')
}
