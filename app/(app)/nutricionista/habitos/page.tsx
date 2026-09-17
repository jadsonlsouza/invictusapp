import { requireClinicalUser } from '@/lib/auth/clinical'
import { createAdminClient } from '@/lib/supabase/admin'
import { getAllPatientsHabitSummaries } from '@/lib/diario/service'
import NutritionistHabitsHub from '@/components/nutritionist/habits-hub'

export const dynamic = 'force-dynamic'

export default async function NutritionistHabitsPage() {
  await requireClinicalUser('nutritionist')
  const admin = createAdminClient()
  const summaries = await getAllPatientsHabitSummaries(admin)

  return <NutritionistHabitsHub patients={summaries} />
}
