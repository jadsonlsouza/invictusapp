import 'server-only'
import { getAuthContext } from '@/lib/supabase/server'

export async function requireClinicalUser(role: 'patient' | 'nutritionist') {
  const { supabase, user, profile } = await getAuthContext()
  if (!user) throw new Error('Entre novamente para continuar.')
  if (!profile || profile.role !== role) throw new Error('Você não tem acesso a esta ação.')
  return { supabase, user, profile }
}

export async function requireIntakePatient() {
  const context = await requireClinicalUser('patient')
  if (context.profile.anamnese_completed_at) throw new Error('Sua anamnese já foi concluída.')
  const { data: patient } = await context.supabase.from('patients').select('id, full_name, email').eq('profile_id', context.user.id).single()
  if (!patient) throw new Error('Seu cadastro ainda não foi vinculado. Fale com seu nutricionista.')
  return { ...context, patient }
}
