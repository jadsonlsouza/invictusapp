import { requireIntakePatient } from '@/lib/auth/clinical'
import { AnamneseWizard } from '@/components/anamnese/new-wizard'
import { draftSchema } from '@/lib/anamnese/schema'
import { requireProfile } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function AnamnesePage() {
  const profile = await requireProfile()
  if (profile.role === 'nutritionist') redirect('/nutricionista')
  if (profile.anamneseCompletedAt) redirect('/paciente')
  const { supabase, patient } = await requireIntakePatient()
  const { data: intake, error } = await supabase.from('anamneses').select('data, current_step').eq('patient_id', patient.id).single()
  if (error || !intake) throw new Error('Não foi possível carregar sua anamnese. Tente novamente.')
  const draft = draftSchema.safeParse(intake.data)
  if (!draft.success) throw new Error('Seu rascunho precisa de revisão. Fale com o nutricionista.')
  return <AnamneseWizard initialData={draft.data} initialStep={intake.current_step} />
}
