import { requireProfile } from '@/lib/supabase/server'

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireProfile()
  return children
}
