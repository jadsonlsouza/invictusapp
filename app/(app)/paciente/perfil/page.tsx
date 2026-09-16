import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'
import { PatientProfileManager, type PatientProfileData } from '@/components/patient/profile-manager'
import { PendingApprovalCard } from '@/components/patient/pending-approval-card'

export const dynamic = 'force-dynamic'

export default async function PatientProfilePage() {
  const { user } = await requireClinicalUser('patient')
  const admin = createAdminClient()

  const [profileResult, patientResult, requestResult] = await Promise.all([
    admin.from('profiles').select('full_name').eq('id', user.id).single(),
    admin.from('patients').select('id, full_name, email, whatsapp').eq('profile_id', user.id).maybeSingle(),
    admin.from('access_requests').select('status').eq('profile_id', user.id).maybeSingle(),
  ])

  if (!patientResult.data) {
    return (
      <main className="clinical-shell">
        <div className="clinical-card intake-card">
          <PendingApprovalCard status={requestResult.data?.status === 'rejected' ? 'rejected' : 'pending'} />
        </div>
      </main>
    )
  }

  const patient = patientResult.data
  const fullName = profileResult.data?.full_name || patient.full_name || ''

  // Fetch anamnese data for goal, weight, height
  const { data: anamnese } = await admin
    .from('anamneses')
    .select('data, completed_at')
    .eq('patient_id', patient.id)
    .maybeSingle()

  const anamneseData = (anamnese?.data || {}) as Record<string, any>

  // Check if avatar_path exists in user_metadata and sign it
  let avatarUrl: string | undefined = undefined
  const avatarPath = user.user_metadata?.avatar_path as string | undefined
  if (avatarPath) {
    const { data: signed } = await admin.storage
      .from('clinical-media')
      .createSignedUrl(avatarPath, 3600)
    if (signed?.signedUrl) {
      avatarUrl = signed.signedUrl
    }
  }

  const initialData: PatientProfileData = {
    fullName,
    email: patient.email || user.email || '',
    whatsapp: patient.whatsapp || '',
    goal: typeof anamneseData.goal === 'string' ? anamneseData.goal : '',
    currentWeight: typeof anamneseData.currentWeight === 'number' ? anamneseData.currentWeight : undefined,
    usualWeight: typeof anamneseData.usualWeight === 'number' ? anamneseData.usualWeight : undefined,
    height: typeof anamneseData.height === 'number' ? anamneseData.height : undefined,
    avatarUrl,
    anamneseCompleted: Boolean(anamnese?.completed_at),
  }

  return <PatientProfileManager initialData={initialData} />
}
