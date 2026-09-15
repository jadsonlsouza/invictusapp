import { redirect } from 'next/navigation'
import { destinationFor } from '@/lib/auth/destination'
import { requireProfile } from '@/lib/supabase/server'

export default async function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile()
  if (destinationFor(profile) !== '/paciente') redirect(destinationFor(profile))
  return children
}
