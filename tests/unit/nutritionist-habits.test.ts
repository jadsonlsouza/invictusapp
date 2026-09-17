import { describe, expect, it, vi } from 'vitest'
import { getAllPatientsHabitSummaries, getPatientFullHabitReport } from '@/lib/diario/service'

describe('Nutritionist Habits Service', () => {
  it('aggregates habit summaries for patients with and without consultancy plans', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [
                    { id: 'prof-1', full_name: 'Carlos Ativo' },
                    { id: 'prof-2', full_name: 'Julia Livre' },
                  ],
                  error: null,
                }),
              }),
            }),
          }
        }
        if (table === 'patients') {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: 'pat-1',
                    profile_id: 'prof-1',
                    full_name: 'Carlos Ativo',
                    email: 'carlos@test.com',
                    whatsapp: '11999999999',
                    plans: [
                      { id: 'plan-1', start_date: '2026-09-01', end_date: '2026-10-01', duration_months: 1 },
                    ],
                  },
                ],
              }),
            }),
          }
        }
        if (table === 'access_requests') {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockResolvedValue({
                data: [
                  { profile_id: 'prof-2', email: 'julia@test.com', whatsapp: '11888888888' },
                ],
              }),
            }),
          }
        }
        if (table === 'goal_versions') {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockResolvedValue({
                data: [{ user_id: 'prof-1' }],
              }),
            }),
          }
        }
        if (table === 'daily_logs') {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [
                    { user_id: 'prof-1', date: '2026-09-17', is_invictus_day: true, daily_score: 95 },
                    { user_id: 'prof-1', date: '2026-09-16', is_invictus_day: true, daily_score: 90 },
                    { user_id: 'prof-2', date: '2026-09-17', is_invictus_day: false, daily_score: 70 },
                  ],
                }),
              }),
            }),
          }
        }
        if (table === 'xp_events') {
          return {
            select: vi.fn().mockReturnValue({
              in: vi.fn().mockResolvedValue({
                data: [
                  { user_id: 'prof-1', amount: 300 },
                  { user_id: 'prof-2', amount: 50 },
                ],
              }),
            }),
          }
        }
        return {
          select: vi.fn().mockReturnValue({
            in: vi.fn().mockResolvedValue({ data: [] }),
          }),
        }
      }),
    } as any

    const summaries = await getAllPatientsHabitSummaries(mockSupabase)

    expect(summaries).toHaveLength(2)

    const carlos = summaries.find(s => s.profileId === 'prof-1')
    expect(carlos).toBeDefined()
    expect(carlos?.fullName).toBe('Carlos Ativo')
    expect(carlos?.email).toBe('carlos@test.com')
    expect(carlos?.consultancyStatus).toBe('active')
    expect(carlos?.consultancyStatusLabel).toBe('Consultoria Ativa')
    expect(carlos?.xp).toBe(300)
    expect(carlos?.invictusDays).toBe(2)
    expect(carlos?.hasGoals).toBe(true)

    const julia = summaries.find(s => s.profileId === 'prof-2')
    expect(julia).toBeDefined()
    expect(julia?.fullName).toBe('Julia Livre')
    expect(julia?.email).toBe('julia@test.com')
    expect(julia?.consultancyStatus).toBe('free')
    expect(julia?.consultancyStatusLabel).toBe('Acesso Livre')
    expect(julia?.xp).toBe(50)
    expect(julia?.invictusDays).toBe(0)
    expect(julia?.hasGoals).toBe(false)
  })

  it('loads full habit report for a patient without requiring active consultancy', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        if (table === 'patients') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({
                  data: {
                    id: 'pat-123',
                    profile_id: 'prof-123',
                    full_name: 'Mariana Lima',
                    email: 'mariana@test.com',
                    whatsapp: '85999998888',
                    plans: [],
                  },
                }),
              }),
            }),
          }
        }
        if (table === 'goal_versions') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                is: vi.fn().mockReturnValue({
                  order: vi.fn().mockReturnValue({
                    order: vi.fn().mockReturnValue({
                      limit: vi.fn().mockReturnValue({
                        maybeSingle: vi.fn().mockResolvedValue({
                          data: {
                            id: 'goal-1',
                            user_id: 'prof-123',
                            food_compliance_target_percent: 85,
                            workout_weekly_target: 4,
                            cardio_weekly_target_minutes: 150,
                            cardio_weekly_target_sessions: 3,
                            water_daily_target_ml: 2500,
                            sleep_min_minutes: 420,
                            sleep_ideal_minutes: 480,
                          },
                        }),
                      }),
                    }),
                  }),
                }),
              }),
            }),
          }
        }
        if (table === 'xp_events') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [{ amount: 150 }],
              }),
            }),
          }
        }
        if (table === 'meal_definitions') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockResolvedValue({
                  data: [
                    { id: 'm-1', name: 'Café da Manhã', display_order: 1, is_active: true },
                    { id: 'm-2', name: 'Almoço', display_order: 2, is_active: true },
                  ],
                }),
              }),
            }),
          }
        }
        if (table === 'daily_logs') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                order: vi.fn().mockReturnValue({
                  limit: vi.fn().mockResolvedValue({
                    data: [
                      {
                        id: 'log-1',
                        date: '2026-09-17',
                        finalized_at: '2026-09-17T22:00:00Z',
                        daily_score: 90,
                        daily_xp: 45,
                        is_invictus_day: true,
                        meal_logs: [
                          { id: 'ml-1', status: 'yes', meal_definitions: { name: 'Café da Manhã' } },
                        ],
                        workout_logs: [{ id: 'wl-1', status: 'yes', duration_minutes: 60 }],
                        cardio_logs: [{ id: 'cl-1', performed: true, duration_minutes: 30 }],
                        water_logs: [{ id: 'wl-1', amount_ml: 2500 }],
                        sleep_logs: [{ id: 'sl-1', sleep_minutes: 480 }],
                      },
                    ],
                  }),
                }),
                gte: vi.fn().mockReturnValue({
                  lte: vi.fn().mockResolvedValue({ data: [] }),
                }),
              }),
            }),
          }
        }
        if (table === 'achievements') {
          return {
            select: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: [
                  { id: 'ach-1', code: 'first_log', name: 'Primeiro Passo', xp_reward: 20 },
                ],
              }),
            }),
          }
        }
        if (table === 'user_achievements') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({
                data: [{ achievement_id: 'ach-1', earned_at: '2026-09-17' }],
              }),
            }),
          }
        }
        if (table === 'weekly_missions') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockResolvedValue({
                  data: [],
                }),
              }),
            }),
          }
        }
        if (table === 'workout_schedule' || table === 'cardio_schedule') {
          return {
            select: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ data: [] }),
            }),
          }
        }

        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockResolvedValue({ data: [] }),
          }),
        }
      }),
    } as any

    const report = await getPatientFullHabitReport(mockSupabase, 'pat-123')

    expect(report).not.toBeNull()
    expect(report?.patientInfo.fullName).toBe('Mariana Lima')
    expect(report?.patientInfo.consultancyStatus).toBe('free')
    expect(report?.patientInfo.consultancyStatusLabel).toBe('Acesso Livre ao Diário')
    expect(report?.goals?.food_compliance_target_percent).toBe(85)
    expect(report?.progress.totalXp).toBe(150)
    expect(report?.mealDefinitions).toHaveLength(2)
    expect(report?.achievements).toHaveLength(1)
    expect(report?.achievements[0].is_unlocked).toBe(true)
    expect(report?.recentLogs).toHaveLength(1)
    expect(report?.recentLogs[0].is_invictus_day).toBe(true)
  })

  it('returns null when patient or profile is not found', async () => {
    const mockSupabase = {
      from: vi.fn().mockImplementation((table: string) => {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: null }),
            }),
          }),
        }
      }),
    } as any

    const report = await getPatientFullHabitReport(mockSupabase, 'non-existent-id')
    expect(report).toBeNull()
  })
})
