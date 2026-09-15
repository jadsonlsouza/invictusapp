import { describe, expect, it } from 'vitest'
import { buildMetricSeries, weightDelta } from '@/lib/insights/metrics'

describe('clinical trends', () => {
  it('omits missing/non-finite values while retaining real zeroes and chronological dates', () => {
    const series = buildMetricSeries([
      { submitted_at: '2026-10-14T02:00:00Z', data: { fastingWeight: 78, adherence: 0 } },
      { submitted_at: '2026-10-06T12:00:00Z', data: { fastingWeight: 80, waterLiters: 2 } },
      { submitted_at: '2026-10-20T12:00:00Z', data: { fastingWeight: null, waterLiters: NaN } },
    ])
    expect(series.find(item => item.key === 'fastingWeight')?.points).toEqual([{ date: '2026-10-06', value: 80 }, { date: '2026-10-13', value: 78 }])
    expect(series.find(item => item.key === 'adherence')?.points).toEqual([{ date: '2026-10-13', value: 0 }])
    expect(series.find(item => item.key === 'waterLiters')?.points).toEqual([{ date: '2026-10-06', value: 2 }])
    expect(series.some(item => item.key === 'sleepHours')).toBe(false)
  })
  it('calculates weight change from intake, never from the first feedback or a missing baseline', () => {
    expect(weightDelta(82, [{ submitted_at: '2026-10-01T12:00:00Z', data: { fastingWeight: 80 } }, { submitted_at: '2026-10-08T12:00:00Z', data: { fastingWeight: 78.3 } }])).toBe(-3.7)
    expect(weightDelta(undefined, [{ submitted_at: '2026-10-01T12:00:00Z', data: { fastingWeight: 80 } }])).toBeNull()
    expect(weightDelta(82, [])).toBeNull()
  })
})
