import { NextRequest } from 'next/server'
import { beforeEach, expect, test, vi } from 'vitest'

const getClaims = vi.fn()

vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: { getClaims } }),
}))

const { proxy } = await import('@/proxy')

beforeEach(() => {
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'publishable-key'
  getClaims.mockReset()
})

test('keeps an authenticated patient request private while refreshing its session', async () => {
  getClaims.mockResolvedValue({ data: { claims: { sub: 'patient-id' } }, error: null })

  const response = await proxy(new NextRequest('https://invictusapp.vercel.app/paciente'))

  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
})

test('redirects a protected route when no valid session claims exist', async () => {
  getClaims.mockResolvedValue({ data: { claims: null }, error: null })

  const response = await proxy(new NextRequest('https://invictusapp.vercel.app/paciente'))

  expect(response.status).toBe(307)
  expect(response.headers.get('location')).toBe('https://invictusapp.vercel.app/login')
})

test('redirects mobile users visiting the root path directly to /login', async () => {
  const response = await proxy(
    new NextRequest('https://invictusapp.vercel.app/', {
      headers: {
        'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
      },
    })
  )

  expect(response.status).toBe(307)
  expect(response.headers.get('location')).toBe('https://invictusapp.vercel.app/login')
})

test('allows desktop users visiting the root path to access the landing page without redirect', async () => {
  const response = await proxy(
    new NextRequest('https://invictusapp.vercel.app/', {
      headers: {
        'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      },
    })
  )

  expect(response.status).toBe(200)
})

test('allows mobile users to view the landing page when landing override query is provided', async () => {
  const response = await proxy(
    new NextRequest('https://invictusapp.vercel.app/?landing=true', {
      headers: {
        'user-agent': 'Mozilla/5.0 (Linux; Android 14; Mobile) Chrome/120.0.0.0',
      },
    })
  )

  expect(response.status).toBe(200)
})
