import { describe, expect, it } from 'vitest'
import { calculatePlanEnd, planStatus, fortalezaDate } from '@/lib/domain/plans'

describe('calendar plans', () => {
  it.each([['2026-01-31', 1, '2026-02-28'], ['2028-01-31', 1, '2028-02-29'], ['2026-12-15', 3, '2027-03-15']])('clamps %s plus %i months', (start, months, end) => {
    expect(calculatePlanEnd(start as string, months as number)).toBe(end)
  })
  it('rejects impossible dates and fractional or nonpositive durations', () => {
    expect(() => calculatePlanEnd('2026-02-30', 1)).toThrow()
    for (const months of [0, -1, 1.5]) expect(() => calculatePlanEnd('2026-01-01', months)).toThrow()
  })
  it.each([['2026-09-06', 'active'], ['2026-09-07', 'expiring'], ['2026-09-14', 'expiring'], ['2026-09-15', 'expired']])('warns inclusively from seven days before expiry: %s', (today, status) => {
    expect(planStatus('2026-09-14', today).status).toBe(status)
  })
  it('uses Fortaleza calendar day across UTC midnight', () => {
    expect(fortalezaDate(new Date('2026-09-15T02:59:59Z'))).toBe('2026-09-14')
    expect(fortalezaDate(new Date('2026-09-15T03:00:00Z'))).toBe('2026-09-15')
  })
})
