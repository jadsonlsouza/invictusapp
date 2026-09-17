import { notFound } from 'next/navigation'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'
import { getPatientFullHabitReport } from '@/lib/diario/service'
import PatientHabitDetailView from '@/components/nutritionist/patient-habit-detail'

export const dynamic = 'force-dynamic'

export default async function PatientRecordHabitsPage({ params }: { params: Promise<{ id: string }> }) {
  await requireClinicalUser('nutritionist')
  const { id } = await params
  if (!id) notFound()

  const admin = createAdminClient()
  const report = await getPatientFullHabitReport(admin, id)

  if (!report) notFound()

  return <PatientHabitDetailView report={report} />
}
