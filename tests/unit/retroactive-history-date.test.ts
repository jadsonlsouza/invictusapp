import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { fortalezaDate } from '@/lib/domain/plans'
import { HistoricoView } from '@/components/diario/historico-view'
import { HojeDashboard } from '@/components/diario/hoje-dashboard'

describe('Regra de virada de dia às 23:59 e Histórico Retroativo', () => {
  it('garante que o dia só muda após às 23:59 no horário de Fortaleza (UTC-3)', () => {
    // 21:00 em Fortaleza (00:00 UTC do dia seguinte) -> ainda deve ser o mesmo dia em Fortaleza!
    const at21hLocal = new Date('2026-09-15T00:00:00Z')
    expect(fortalezaDate(at21hLocal)).toBe('2026-09-14')

    // 23:59:00 em Fortaleza (02:59:00 UTC do dia seguinte) -> ainda deve ser 14/09
    const at2359Local = new Date('2026-09-15T02:59:00Z')
    expect(fortalezaDate(at2359Local)).toBe('2026-09-14')

    // 23:59:59 em Fortaleza (02:59:59 UTC) -> ainda deve ser 14/09
    const at235959Local = new Date('2026-09-15T02:59:59Z')
    expect(fortalezaDate(at235959Local)).toBe('2026-09-14')

    // 00:00:00 em diante (após às 23:59) -> agora sim vira para 15/09!
    const atMidnightLocal = new Date('2026-09-15T03:00:00Z')
    expect(fortalezaDate(atMidnightLocal)).toBe('2026-09-15')
  })

  it('renderiza botões de alteração para dias no histórico', () => {
    const logs = [
      {
        id: 'log-1',
        date: '2026-09-14',
        finalized_at: '2026-09-14T20:00:00Z',
        daily_score: 85,
        daily_xp: 30,
        is_invictus_day: true,
        workout_status: 'yes',
        cardio_performed: true,
        cardio_minutes: 30,
        water_amount: 3000,
        sleep_minutes: 480,
      },
    ]

    const html = renderToStaticMarkup(
      createElement(HistoricoView, {
        logs,
        goals: { water_daily_target_ml: 3000, sleep_ideal_minutes: 480 },
        todayStr: '2026-09-15',
      })
    )

    // Deve conter link com parâmetro ?date=2026-09-14 para alteração
    expect(html).toContain('href="/paciente?date=2026-09-14"')
    expect(html).toContain('Alterar')
  })

  it('exibe banner de edição retroativa no HojeDashboard quando visualizando dia passado', () => {
    const html = renderToStaticMarkup(
      createElement(HojeDashboard, {
        dateStr: '2026-09-14',
        todayStr: '2026-09-15',
        isViewingPastOrFuture: true,
        prevDateStr: '2026-09-13',
        nextDateStr: '2026-09-15',
        formattedDate: 'segunda-feira, 14 de setembro',
        weekNumber: 38,
        hasGoals: true,
        goals: {},
        dailyLog: { id: 'd-1', date: '2026-09-14' },
        initialMeals: [],
        initialWorkout: null,
        workoutPlanned: true,
        workoutRestPlanned: false,
        initialCardio: null,
        cardioPlanned: false,
        cardioPlannedDuration: 30,
        waterConsumedMl: 2000,
        initialSleep: null,
        scoreDetails: {
          totalScore: 75,
          food: { score: 75, applicable: true },
          workout: { score: 25, applicable: true },
          cardio: { score: 20, applicable: true },
          water: { score: 20, applicable: true },
          sleep: { score: 10, applicable: true },
        },
        isFinalized: false,
      })
    )

    expect(html).toContain('Edição Retroativa de Registro')
    expect(html).toContain('14/09/2026')
    expect(html).toContain('Voltar para Hoje')
  })
})
