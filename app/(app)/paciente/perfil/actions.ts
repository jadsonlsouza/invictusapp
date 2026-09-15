'use server'

import { revalidatePath } from 'next/cache'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'

export async function updatePatientProfileAction(input: {
  fullName: string
  whatsapp: string
  goal?: string
  currentWeight?: number
  usualWeight?: number
  height?: number
  avatarDataUrl?: string
}) {
  const { user, supabase } = await requireClinicalUser('patient')
  const admin = createAdminClient()

  const { data: patient, error: patientError } = await admin
    .from('patients')
    .select('id, full_name, whatsapp')
    .eq('profile_id', user.id)
    .single()

  if (patientError || !patient) {
    throw new Error('Não foi possível localizar o cadastro do paciente.')
  }

  const trimmedName = input.fullName.trim()
  if (trimmedName.length < 2) {
    throw new Error('O nome deve conter pelo menos 2 caracteres.')
  }

  const trimmedWhatsapp = input.whatsapp.trim()
  if (trimmedWhatsapp.length < 10) {
    throw new Error('Informe um número de WhatsApp válido com DDD.')
  }

  // Update profiles table
  await admin
    .from('profiles')
    .update({ 
      full_name: trimmedName,
      updated_at: new Date().toISOString()
    })
    .eq('id', user.id)

  // Update patients table
  await admin
    .from('patients')
    .update({
      full_name: trimmedName,
      whatsapp: trimmedWhatsapp
    })
    .eq('id', patient.id)

  // Update anamnese data (goal, weights, height)
  const { data: anamnese } = await admin
    .from('anamneses')
    .select('id, data')
    .eq('patient_id', patient.id)
    .maybeSingle()

  if (anamnese) {
    const existingData = (anamnese.data || {}) as Record<string, any>
    const updatedData = {
      ...existingData,
      name: trimmedName,
      ...(input.goal !== undefined ? { goal: input.goal.trim() } : {}),
      ...(input.currentWeight ? { currentWeight: Number(input.currentWeight) } : {}),
      ...(input.usualWeight ? { usualWeight: Number(input.usualWeight) } : {}),
      ...(input.height ? { height: Number(input.height) } : {})
    }

    await admin
      .from('anamneses')
      .update({
        data: updatedData,
        updated_at: new Date().toISOString()
      })
      .eq('id', anamnese.id)
  }

  // If avatarDataUrl is provided (base64 image)
  if (input.avatarDataUrl && input.avatarDataUrl.startsWith('data:image/')) {
    try {
      const matches = input.avatarDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/)
      if (matches) {
        const mime = matches[1]
        const base64Data = matches[2]
        const buffer = Buffer.from(base64Data, 'base64')
        const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg'
        const filePath = `${patient.id}/avatar-${Date.now()}.${ext}`

        const { error: uploadError } = await admin.storage
          .from('clinical-media')
          .upload(filePath, buffer, { contentType: mime, upsert: true })

        if (!uploadError) {
          await supabase.auth.updateUser({
            data: { avatar_path: filePath }
          })
        }
      }
    } catch (e) {
      console.error('Erro ao salvar avatar:', e)
    }
  }

  revalidatePath('/paciente')
  revalidatePath('/paciente/perfil')
  revalidatePath('/nutricionista/pacientes')
  revalidatePath(`/nutricionista/pacientes/${patient.id}`)

  return { success: true }
}

export async function updatePatientPasswordAction(newPassword: string) {
  const { supabase } = await requireClinicalUser('patient')

  if (!newPassword || newPassword.length < 6) {
    throw new Error('A nova senha deve conter pelo menos 6 caracteres.')
  }

  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    throw new Error(error.message || 'Não foi possível alterar a senha.')
  }

  return { success: true }
}
