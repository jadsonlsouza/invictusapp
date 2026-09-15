import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Profile } from '@/lib/auth/destination'

function environment() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) return null
  return { url, key }
}

export async function createClient() {
  const config = environment()
  if (!config) throw new Error('Supabase environment variables are not configured.')

  const cookieStore = await cookies()
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot mutate cookies. Middleware refreshes sessions instead.
        }
      },
    },
  })
}

export async function requireProfile(): Promise<Profile> {
  if (!environment()) redirect('/login')

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, anamnese_completed_at')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || (profile.role !== 'patient' && profile.role !== 'nutritionist')) {
    redirect('/login')
  }

  return {
    role: profile.role,
    anamneseCompletedAt: profile.anamnese_completed_at,
  }
}
