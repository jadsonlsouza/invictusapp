import { createClient } from '@supabase/supabase-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getDailyData, getWeeklySummaries } from '@/lib/diario/service'

type Row = Record<string, any>

const logs: Row[] = [
  { id: 'outside-before', date: '2026-08-31', is_invictus_day: true },
  {
    id: 'monday', date: '2026-09-07', is_invictus_day: true,
    meal_logs: [{ status: 'yes' }],
    workout_logs: { status: 'yes', duration_minutes: 60 },
    cardio_logs: { performed: true, duration_minutes: 30 },
    water_logs: [{ amount_ml: 1000 }, { amount_ml: 1000 }],
    sleep_logs: { sleep_minutes: 480 },
  },
  {
    id: 'tuesday', date: '2026-09-15', is_invictus_day: false,
    meal_logs: [{ status: 'yes' }, { status: 'no' }],
    workout_logs: { status: 'off', duration_minutes: null },
    cardio_logs: { performed: false, duration_minutes: null },
    water_logs: [{ amount_ml: 1000 }, { amount_ml: 500 }],
    sleep_logs: null,
  },
  {
    id: 'wednesday', date: '2026-09-16', is_invictus_day: true,
    meal_logs: [{ status: 'yes' }, { status: 'yes' }, { status: 'yes' }],
    workout_logs: [{ status: 'yes', duration_minutes: 45 }],
    cardio_logs: [{ performed: true, duration_minutes: 20 }],
    water_logs: [],
    sleep_logs: [{ sleep_minutes: 0 }],
  },
  {
    id: 'thursday', date: '2026-09-17', is_invictus_day: false,
    meal_logs: [{ status: 'free_meal' }, { status: 'not_applicable' }],
    workout_logs: { status: 'yes', duration_minutes: 75 },
    cardio_logs: { performed: true, duration_minutes: 40 },
    water_logs: [{ amount_ml: 2500 }],
    sleep_logs: { sleep_minutes: 480 },
  },
  { id: 'outside-after', date: '2026-09-22', is_invictus_day: true },
]

function relationalRows(value: Row | Row[] | null | undefined): Row[] {
  return Array.isArray(value) ? value : value ? [value] : []
}

function clientWithData(dailyLogs: Row[] = logs, beforeResponse?: (url: URL) => Promise<void>) {
  const requests: URL[] = []
  const client = createClient('https://test.supabase.co', 'test-publishable-key', {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        await beforeResponse?.(url)
        const table = url.pathname.split('/').at(-1)!
        let rows: Row[] = []

        if (table === 'daily_logs') {
          rows = dailyLogs.filter(log => url.searchParams.getAll('date').every(filter => {
            const [operator, value] = filter.split('.')
            return operator === 'gte' ? log.date >= value : operator === 'lte' ? log.date <= value : log.date === value
          }))
        } else if (table.endsWith('_logs')) {
          const ids = url.searchParams.get('daily_log_id')?.replace(/^in\.\(|\)$/g, '').split(',') || []
          rows = dailyLogs.filter(log => ids.includes(log.id)).flatMap(log =>
            relationalRows(log[table]).map(row => ({ ...row, daily_log_id: log.id })))
        } else if (table === 'meal_definitions') {
          rows = [{ id: 'meal-1', name: 'Almoço', display_order: 0, is_active: true }]
        }

        return new Response(JSON.stringify(rows), { status: 200, headers: { 'Content-Type': 'application/json' } })
      },
    },
  })
  return { client, requests }
}

afterEach(() => vi.useRealTimers())

describe('diary fetching without sequential route waterfalls', () => {
  it.each([1, 3, 12])('loads %i weeks with one user-scoped query for the complete date interval', async weeksCount => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-17T12:00:00Z'))
    const { client, requests } = clientWithData()

    const result = await getWeeklySummaries(client, 'patient-1', weeksCount)

    expect(result.weeks).toHaveLength(weeksCount)
    expect(requests).toHaveLength(1)
    expect(requests[0].pathname).toBe('/rest/v1/daily_logs')
    expect(requests[0].searchParams.get('user_id')).toBe('eq.patient-1')
    expect(requests[0].searchParams.getAll('date')).toEqual([
      `gte.${({ 1: '2026-09-15', 3: '2026-09-01', 12: '2026-06-30' } as Record<number, string>)[weeksCount]}`,
      'lte.2026-09-21',
    ])
    expect(requests[0].searchParams.get('select')).toContain('meal_logs(status)')
    expect(requests[0].searchParams.get('select')).toContain('water_logs(amount_ml)')
  })

  it('preserves Tuesday boundaries, empty weeks, daily averages and nullable relations', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-09-17T12:00:00Z'))
    const { client } = clientWithData()

    const result = await getWeeklySummaries(client, 'patient-1', 3)

    expect(result.weeks.map(week => [week.weekStart, week.weekEnd])).toEqual([
      ['2026-09-01', '2026-09-07'], ['2026-09-08', '2026-09-14'], ['2026-09-15', '2026-09-21'],
    ])
    expect(result.weeks[0]).toMatchObject({ hasData: true, foodCompliance: 100, trainingDays: 1, invictusDaysCount: 1 })
    expect(result.weeks[1]).toMatchObject({ hasData: false, foodCompliance: null, trainingDays: 0, waterAvgMl: null })
    expect(result.weeks[2]).toMatchObject({
      hasData: true, foodCompliance: 75, trainingDays: 2, trainingAvgDuration: 60,
      cardioDays: 2, cardioAvgDuration: 30, waterAvgMl: 2000, sleepAvgMinutes: 240, invictusDaysCount: 1,
    })
    expect(result.generalPeriodAverage).toEqual({
      foodCompliance: 87.5, trainingDays: 1, trainingAvgDuration: 60, cardioDays: 1,
      cardioAvgDuration: 30, waterAvgMl: 2000, sleepAvgMinutes: 360, invictusDaysCount: 0.7,
    })
  })

  it('starts goals, schedules and the daily log before the meals request resolves', async () => {
    let releaseMeals!: () => void
    const mealsReady = new Promise<void>(resolve => { releaseMeals = resolve })
    const { client, requests } = clientWithData([], async url => {
      if (url.pathname.endsWith('/meal_definitions')) await mealsReady
    })
    const pending = getDailyData(client, 'patient-1', '2026-09-17')

    try {
      await new Promise<void>(resolve => setTimeout(resolve, 0))
      expect(requests.map(url => url.pathname.split('/').at(-1))).toEqual(expect.arrayContaining([
        'meal_definitions', 'goal_versions', 'workout_schedule', 'cardio_schedule', 'daily_logs',
      ]))
    } finally {
      releaseMeals()
      await pending
    }
  })
})
