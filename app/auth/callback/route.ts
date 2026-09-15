import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { destinationFor, type Profile } from '@/lib/auth/destination'

export async function GET(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  const code = request.nextUrl.searchParams.get('code')

  if (!url || !key || !code) return NextResponse.redirect(new URL('/login', request.url))

  const response = NextResponse.redirect(new URL('/login', request.url))
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data: { user }, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !user) return response

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, anamnese_completed_at')
    .eq('id', user.id)
    .maybeSingle()

  const destination = destinationFor(profile ? {
    role: profile.role,
    anamneseCompletedAt: profile.anamnese_completed_at,
  } as Profile : null)
  return NextResponse.redirect(new URL(destination, request.url), { headers: response.headers })
}
