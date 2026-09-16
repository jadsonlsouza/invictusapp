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
