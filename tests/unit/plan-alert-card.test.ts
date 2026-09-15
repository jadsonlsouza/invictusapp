import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
import { createClient } from '@/lib/supabase/server'
import { PlanAlerts } from '@/components/insights/plan-alerts'

afterEach(() => vi.useRealTimers())
it.each([['2026-10-26', 'Faltam 5 dias'], ['2026-10-30', 'Falta 1 dia'], ['2026-10-31', 'Vence hoje']])('renders a persisted seven-day alert on %s with the current remaining days', async (today, expected) => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(`${today}T15:00:00Z`))
  const query = { select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), gte: vi.fn().mockReturnThis(), order: vi.fn().mockResolvedValue({ data: [{ id: 'alert', patient_id: 'patient', window_date: '2026-10-31', message: 'Faltam 7 dias para o vencimento.', patients: { full_name: 'Ana' } }], error: null }) }
  vi.mocked(createClient).mockResolvedValue({ from: () => query } as unknown as Awaited<ReturnType<typeof createClient>>)
  const html = renderToStaticMarkup(await PlanAlerts({ recipientId: 'recipient' }))
  expect(html).toContain(expected)
  expect(html).not.toContain('Faltam 7 dias')
})
