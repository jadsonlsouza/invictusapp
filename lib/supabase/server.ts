import { createServerClient } from '@supabase/ssr'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { Profile } from '@/lib/auth/destination'

function environment() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) return null
  return { url, key }
}

export const createClient = cache(async function createClient() {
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
})

// React cache only shares these reads within one server render. Each request
// verifies its own cookies/user and reads the current role from the database.
export const getAuthContext = cache(async () => {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return { supabase, user: null, profile: null }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role, anamnese_completed_at, full_name, timezone, week_start_day')
    .eq('id', user.id)
    .maybeSingle()

  return { supabase, user, profile: profileError ? null : profile }
})

export async function requireProfile(): Promise<Profile> {
  if (!environment()) redirect('/login')

  const { user, profile } = await getAuthContext()
  if (!user) redirect('/login')

  if (!profile || (profile.role !== 'patient' && profile.role !== 'nutritionist')) {
    redirect('/login')
  }

  return {
    role: profile.role,
    anamneseCompletedAt: profile.anamnese_completed_at,
  }
}
