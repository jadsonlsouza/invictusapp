import { describe, expect, it } from 'vitest'
import { buildMetricSeries, weightDelta, periodInsights } from '@/lib/insights/metrics'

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

describe('period insights', () => {
  const feedbacks = [
    { submitted_at: '2026-08-01T12:00:00Z', data: { fastingWeight: 90 } },
    { submitted_at: '2026-09-02T02:00:00Z', data: { fastingWeight: 82, adherence: 0 } },
    { submitted_at: '2026-09-08T12:00:00Z', data: { fastingWeight: null, adherence: 100 } },
    { submitted_at: '2026-09-09T12:00:00Z', data: { fastingWeight: 80 } },
    { submitted_at: '2026-10-01T12:00:00Z', data: { fastingWeight: 1 } },
  ]
  it('filters inclusive Fortaleza calendar days and computes averages and changes only from recorded values', () => {
    const result = periodInsights(feedbacks, '2026-09-01', '2026-09-30')
    expect(result.feedbackCount).toBe(3)
    expect(result.summaries.find(item => item.key === 'fastingWeight')).toMatchObject({ average: 81, change: -2, count: 2 })
    expect(result.summaries.find(item => item.key === 'adherence')).toMatchObject({ average: 50, change: 100, count: 2 })
    expect(result.summaries.some(item => item.key === 'sleepHours')).toBe(false)
    expect(result.regularity).toEqual({ weeksWithFeedback: 2, totalWeeks: 5, percent: 40 })
    expect(periodInsights(feedbacks, '2026-08-01', '2026-09-30').feedbackCount).toBe(4)
  })
  it('has no invented mean or trend for missing data or a single observation', () => {
    expect(periodInsights([], '2026-09-01', '2026-09-30').summaries).toEqual([])
    const result = periodInsights([{ submitted_at: '2026-09-01T12:00:00Z', data: { fastingWeight: 80, sleepHours: NaN } }], '2026-09-01', '2026-09-30')
    expect(result.summaries).toHaveLength(1)
    expect(result.summaries[0]).toMatchObject({ average: 80, change: null, count: 1 })
  })
  it('tracks declared qualitative answers, medication and adjustment flags without inventing absent answers', () => {
    const result = periodInsights([
      { submitted_at: '2026-09-01T15:00:00Z', data: { bowelFrequency: 'Diária', mostHungryMeal: 'Almoço', adherence: 70, adherenceReason: 'Viagem', newMedication: true, medicationDetails: 'Prescrição recente', needsAdjustment: false } },
      { submitted_at: '2026-09-09T15:00:00Z', data: { leastHungryMeal: 'Jantar', newMedication: false, medicationDetails: 'Texto antigo', needsAdjustment: true, adjustmentDetails: 'Mais opções' } },
      { submitted_at: '2026-09-22T15:00:00Z', data: { fastingWeight: 80 } },
    ], '2026-09-01', '2026-09-30')
    expect(result.timelines.find(item => item.key === 'bowelFrequency')?.points).toEqual([{ date: '2026-09-01', value: 'Diária' }])
    expect(result.timelines.find(item => item.key === 'adherenceReason')?.points).toHaveLength(1)
    expect(result.events.newMedication).toMatchObject({ known: 2, count: 1, points: [{ date: '2026-09-01', detail: 'Prescrição recente' }] })
    expect(result.events.needsAdjustment).toMatchObject({ known: 2, count: 1 })
    expect(result.cadence).toMatchObject({ onTime: 2, late: 1, longestStreak: 2, missingWeeks: ['2026-09-14', '2026-09-28'] })
  })
  it('calculates weekly weight changes only across adjacent recorded weeks and retains empty event state', () => {
    const result = periodInsights([
      { submitted_at: '2026-09-01T15:00:00Z', data: { fastingWeight: 80 } },
      { submitted_at: '2026-09-08T15:00:00Z', data: { fastingWeight: 78 } },
      { submitted_at: '2026-09-22T15:00:00Z', data: { fastingWeight: 76 } },
    ], '2026-09-01', '2026-09-30')
    expect(result.weeklyWeight).toEqual([{ date: '2026-09-08', change: -2, percent: -2.5 }])
    expect(result.events.newMedication).toMatchObject({ known: 0, count: 0, points: [] })
    expect(result.timelines).toEqual([])
  })
})
