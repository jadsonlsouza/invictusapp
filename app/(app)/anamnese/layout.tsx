import { redirect } from 'next/navigation'
import { requireProfile } from '@/lib/supabase/server'

export default async function AnamneseLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile()
  if (profile.role === 'nutritionist') redirect('/nutricionista')
  if (profile.anamneseCompletedAt) redirect('/paciente')
  return children
}
