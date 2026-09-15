import { expect, it, vi, afterEach } from 'vitest'
vi.mock('@/lib/domain/alerts', () => ({ createPlanAlerts: vi.fn().mockResolvedValue(2) }))
import { GET } from '@/app/api/cron/plan-alerts/route'
afterEach(() => vi.unstubAllEnvs())
it('fails closed without a configured secret or valid Bearer authorization', async () => {
  vi.stubEnv('CRON_SECRET', '')
  expect((await GET(new Request('https://example.test/api/cron/plan-alerts'))).status).toBe(401)
  vi.stubEnv('CRON_SECRET', 'local-cron-secret')
  expect((await GET(new Request('https://example.test/api/cron/plan-alerts', { headers: { authorization: 'Bearer wrong' } }))).status).toBe(401)
})
it('returns the alert creation result for an authorized request', async () => {
  vi.stubEnv('CRON_SECRET', 'local-cron-secret')
  const result = await GET(new Request('https://example.test/api/cron/plan-alerts', { headers: { authorization: 'Bearer local-cron-secret' } }))
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual({ created: 2 })
  expect(result.headers.get('cache-control')).toBe('no-store')
})
