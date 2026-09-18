import { beforeEach, expect, test, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  getUser: vi.fn(), from: vi.fn(), select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn(),
}))
vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({ cookies: async () => ({ getAll: () => [] }) }))
vi.mock('next/navigation', () => ({ redirect: (path: string) => { throw new Error(`redirect:${path}`) } }))
vi.mock('@supabase/ssr', () => ({
  createServerClient: () => ({ auth: { getUser: mock.getUser }, from: mock.from }),
}))

import { requireProfile } from '@/lib/supabase/server'
import { requireClinicalUser } from '@/lib/auth/clinical'

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'test-key')
  mock.getUser.mockResolvedValue({ data: { user: { id: 'patient-one', email: 'one@example.test' } }, error: null })
  mock.from.mockReturnValue({ select: mock.select })
  mock.select.mockReturnValue({ eq: mock.eq })
  mock.eq.mockReturnValue({ maybeSingle: mock.maybeSingle, single: mock.maybeSingle })
  mock.maybeSingle.mockResolvedValue({ data: { role: 'patient', anamnese_completed_at: null, full_name: 'Paciente Um' }, error: null })
})

test('returns the verified identity and current profile for the requested role', async () => {
  const result = await requireClinicalUser('patient')
  expect(result.user.id).toBe('patient-one')
  expect(result.profile.full_name).toBe('Paciente Um')
  expect(mock.eq).toHaveBeenCalledWith('id', 'patient-one')
  expect(mock.select).toHaveBeenCalledWith(expect.stringContaining('full_name'))
})

test('keeps layout authorization based on the database role', async () => {
  expect(await requireProfile()).toEqual({ role: 'patient', anamneseCompletedAt: null })
  await expect(requireClinicalUser('nutritionist')).rejects.toThrow('Você não tem acesso')
})

test('does not query profiles without a verified user', async () => {
  mock.getUser.mockResolvedValue({ data: { user: null }, error: new Error('expired') })
  await expect(requireProfile()).rejects.toThrow('redirect:/login')
  await expect(requireClinicalUser('patient')).rejects.toThrow('Entre novamente')
  expect(mock.from).not.toHaveBeenCalled()
})

test('fails closed when the profile cannot be verified', async () => {
  mock.maybeSingle.mockResolvedValue({ data: null, error: new Error('unavailable') })
  await expect(requireProfile()).rejects.toThrow('redirect:/login')
  await expect(requireClinicalUser('patient')).rejects.toThrow('Você não tem acesso')
})
