import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

const protectedPrefixes = ['/anamnese', '/paciente', '/nutricionista']

export function isMobileUserAgent(userAgent: string): boolean {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|mobile|CriOS/i.test(userAgent)
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === '/') {
    const userAgent = request.headers.get('user-agent') || ''
    const hasLandingOverride = request.nextUrl.searchParams.has('landing')
    if (!hasLandingOverride && isMobileUserAgent(userAgent)) {
      return NextResponse.redirect(new URL('/login', request.url))
    }
    return NextResponse.next()
  }

  const isProtected = protectedPrefixes.some((prefix) => request.nextUrl.pathname.startsWith(prefix))
  if (!isProtected) return NextResponse.next()

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return NextResponse.redirect(new URL('/login', request.url))

  let response = NextResponse.next({ request })
  response.headers.set('Cache-Control', 'private, no-store')
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        response.headers.set('Cache-Control', 'private, no-store')
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) return NextResponse.redirect(new URL('/login', request.url))
  return response
}

export const config = {
  matcher: ['/', '/anamnese/:path*', '/paciente/:path*', '/nutricionista/:path*'],
}
