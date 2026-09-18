import { beforeEach, expect, test, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  getUser: vi.fn(), revalidate: vi.fn(), save: vi.fn(), water: vi.fn(), undo: vi.fn(), finalize: vi.fn(), reopen: vi.fn(),
}))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: mock.getUser } }) }))
vi.mock('next/cache', () => ({ revalidatePath: mock.revalidate }))
vi.mock('@/lib/diario/service', () => ({
  saveDailyPillars: mock.save, quickAddWater: mock.water, undoLastWater: mock.undo,
  finalizeDay: mock.finalize, reopenDay: mock.reopen,
}))

import { saveDailyPillarsAction, quickAddWaterAction, undoLastWaterAction, finalizeDayAction, reopenDayAction } from '@/app/(app)/paciente/diario/actions'

beforeEach(() => {
  vi.resetAllMocks()
  mock.getUser.mockResolvedValue({ data: { user: { id: 'patient-one' } } })
})

test.each([
  ['save habits', () => saveDailyPillarsAction('2026-09-17', {})],
  ['add water', () => quickAddWaterAction('2026-09-17', 250)],
  ['undo water', () => undoLastWaterAction('2026-09-17')],
  ['finalize day', () => finalizeDayAction('2026-09-17')],
  ['reopen day', () => reopenDayAction('2026-09-17')],
] as const)('%s invalidates preloaded views so a subsequent tab shows the new data', async (_name, action) => {
  await action()
  for (const path of ['/paciente', '/paciente/historico', '/paciente/analise', '/paciente/jornada']) {
    expect(mock.revalidate).toHaveBeenCalledWith(path)
  }
})

test('failed saves do not invalidate preloaded data or report success', async () => {
  mock.water.mockRejectedValue(new Error('save failed'))
  await expect(quickAddWaterAction('2026-09-17', 250)).rejects.toThrow('save failed')
  expect(mock.revalidate).not.toHaveBeenCalled()
})
