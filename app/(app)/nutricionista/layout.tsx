import { redirect } from 'next/navigation'
import { destinationFor } from '@/lib/auth/destination'
import { requireProfile } from '@/lib/supabase/server'

export default async function NutritionistLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile()
  if (profile.role !== 'nutritionist') redirect(destinationFor(profile))
  return children
}
