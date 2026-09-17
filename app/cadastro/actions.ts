'use server'

import { createAdminClient } from '@/lib/supabase/admin'

export type RegisterResult = {
  success: boolean
  error?: string
}

export async function registerPatientAction({
  fullName,
  email,
  whatsapp,
  goal,
  password,
}: {
  fullName: string
  email: string
  whatsapp: string
  goal: string
  password: string
}): Promise<RegisterResult> {
  const cleanName = String(fullName || '').trim()
  const cleanEmail = String(email || '').trim().toLowerCase()
  const cleanWhatsapp = String(whatsapp || '').replace(/\D/g, '')
  const cleanGoal = String(goal || '').trim()
  const cleanPassword = String(password || '')

  if (cleanName.length < 2 || cleanWhatsapp.length < 10 || cleanPassword.length < 6) {
    return {
      success: false,
      error: 'Preencha nome, WhatsApp com DDD e uma senha de pelo menos 6 caracteres.',
    }
  }

  try {
    const admin = createAdminClient()

    // Create user with email_confirm: true so no confirmation email is required
    const { data, error } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: {
        full_name: cleanName,
        whatsapp: cleanWhatsapp,
        goal: cleanGoal,
        signup_origin: 'self_service',
      },
    })

    if (error) {
      const msg = error.message?.toLowerCase() || ''
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists') || error.status === 422) {
        return { success: false, error: 'Este e-mail já está cadastrado. Tente entrar.' }
      }
      return { success: false, error: error.message || 'Não foi possível concluir o cadastro agora.' }
    }

    if (!data.user) {
      return { success: false, error: 'Não foi possível criar o acesso.' }
    }

    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Erro inesperado ao cadastrar.' }
  }
}
