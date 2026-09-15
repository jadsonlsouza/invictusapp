import { describe, expect, it } from 'vitest'
import {
  calculateFoodCompliance,
  calculateFoodGameScore,
  calculateWorkoutMetrics,
  calculateCardioMetrics,
  calculateWaterDaily,
  calculateWaterWeeklyAverage,
  calculateSleepEvaluation,
  calculateSleepNote,
  calculateDailyScore,
  calculateDailyXp,
  calculateLevelFromXp,
  calculatePeriodAverage,
  getWeekCycleBounds,
  checkInvictusDay,
  calculateStreak,
  calculateConsistency14,
  MealRecord,
  WorkoutRecord,
} from '@/lib/diario/calculations'

describe('Diário Invictus — Testes Obrigatórios da Planilha & Regras de Negócio', () => {
  // Seção 96: Teste Alimentação
  it('seção 96: calcula cumprimento alimentar oficial da planilha e score de gamificação', () => {
    const meals: MealRecord[] = [
      { status: 'yes' },
      { status: 'yes' },
      { status: 'partial' },
      { status: 'no' },
      { status: 'free_meal' },
      { status: 'not_applicable' },
    ]

    // Denominador: 6 - 2 (livre + n/a) = 4
    // Numerador oficial: 2 (Sim) -> 2/4 = 50%
    const officialCompliance = calculateFoodCompliance(meals)
    expect(officialCompliance).toBe(50)

    // Gamificação: (2*1 + 1*0.5) / 4 = 2.5 / 4 = 62.5%
    const gameScore = calculateFoodGameScore(meals)
    expect(gameScore).toBe(62.5)
  })

  // Seção 97: Teste Água
  it('seção 97: calcula percentual diário de água, meta atingida e pontuação limitada a 100', () => {
    // 2400 ml com meta 3000 ml
    const r1 = calculateWaterDaily(2400, 3000)
    expect(r1.percentage).toBe(80)
    expect(r1.goalReached).toBe(false)
    expect(r1.visualProgress).toBe(0.8)

    // 3000 ml com meta 3000 ml
    const r2 = calculateWaterDaily(3000, 3000)
    expect(r2.percentage).toBe(100)
    expect(r2.goalReached).toBe(true)
    expect(r2.visualProgress).toBe(1)

    // 3500 ml com meta 3000 ml
    const r3 = calculateWaterDaily(3500, 3000)
    expect(Number(r3.percentage.toFixed(2))).toBe(116.67)
    expect(r3.goalReached).toBe(true)
    expect(r3.visualProgress).toBe(1) // visualmente limitado a 100%

    // No score do pilar, água de 3500ml não dá mais de 100
    const pillarScore = calculateDailyScore({
      date: '2026-09-15',
      waterAmountMl: 3500,
      waterTargetMl: 3000,
    })
    expect(pillarScore.water.score).toBe(100)
  })

  // Seção 98: Teste Sono
  it('seção 98: calcula classificação de sono conforme os limiares e nota arredondada', () => {
    // 6h59 = 419 min -> Abaixo do recomendado
    expect(calculateSleepEvaluation(419)).toBe('below_recommended')

    // 7h00 = 420 min -> Aceitável
    expect(calculateSleepEvaluation(420)).toBe('acceptable')

    // 7h59 = 479 min -> Aceitável
    expect(calculateSleepEvaluation(479)).toBe('acceptable')

    // 8h00 = 480 min -> Adequado
    expect(calculateSleepEvaluation(480)).toBe('adequate')

    // Score informado: 82 -> nota: 8 (round(82/10))
    expect(calculateSleepNote(82)).toBe(8)
    expect(calculateSleepNote(85)).toBe(9)
    expect(calculateSleepNote(74)).toBe(7)
  })

  // Seção 99 & 20: Teste Treino
  it('seção 99 e 20: contabiliza dias de treino e não penaliza nem subtrai Off (descanso planejado)', () => {
    const weekWorkouts: WorkoutRecord[] = [
      { status: 'yes', duration_minutes: 60 },
      { status: 'yes', duration_minutes: 45 },
      { status: 'off' },
      { status: 'no' },
      { status: 'yes', duration_minutes: 75 },
      { status: 'off' },
      { status: 'no' },
    ]

    const result = calculateWorkoutMetrics(weekWorkouts)
    // Exatamente 3 dias de treino (NUNCA 3 - 2 = 1)
    expect(result.trainingDays).toBe(3)
    // Média de duração: (60 + 45 + 75) / 3 = 180 / 3 = 60 min
    expect(result.averageDuration).toBe(60)
  })

  // Seção 100: Teste Cardio
  it('seção 100: calcula dias de cardio, total de minutos, média e meta semanal atingida', () => {
    const cardios = [
      { performed: true, duration_minutes: 30 },
      { performed: true, duration_minutes: 45 },
      { performed: true, duration_minutes: 60 },
      { performed: false },
    ]

    const result = calculateCardioMetrics(cardios, 120)
    expect(result.activeDays).toBe(3)
    expect(result.totalMinutes).toBe(135)
    expect(result.averageDuration).toBe(45)
    expect(result.goalReached).toBe(true) // 135 >= 120
  })

  // Seção 101: Teste Média de Água
  it('seção 101: calcula consumo médio semanal de água considerando estritamente valores > 0', () => {
    const dailyWaterAmounts = [3000, 0, 2500, null, 3500, 0, 3000]

    // (3000 + 2500 + 3500 + 3000) / 4 = 12000 / 4 = 3000 ml
    const avg = calculateWaterWeeklyAverage(dailyWaterAmounts)
    expect(avg).toBe(3000)
  })

  // Seção 102: Teste Média Geral do Período
  it('seção 102: calcula média geral do período sobre as semanas consolidadas', () => {
    const weeklyCompliances = [80, 90, 70]
    expect(calculatePeriodAverage(weeklyCompliances)).toBe(80)

    const withNulls = [80, null, 90, undefined, 70]
    expect(calculatePeriodAverage(withNulls)).toBe(80)
  })

  // Seção 33-36: Score do Dia & Redistribuição Proporcional de Pesos
  it('seção 35-36: redistribui pesos proporcionalmente quando há pilares não aplicáveis', () => {
    // Exemplo exato da Seção 36:
    // Alimentação = 80 (peso 30)
    // Treino = 100 (peso 20)
    // Cardio = N/A (peso 15 excluído)
    // Água = 90 (peso 15)
    // Sono = 75 (peso 20)
    // Pesos aplicáveis = 30 + 20 + 15 + 20 = 85
    // Cálculo: (80*30 + 100*20 + 90*15 + 75*20) / 85 = (2400 + 2000 + 1350 + 1500) / 85 = 7250 / 85 = 85.29 -> 85
    const scoreDetail = calculateDailyScore({
      date: '2026-09-15',
      meals: [
        { status: 'yes' },
        { status: 'yes' },
        { status: 'yes' },
        { status: 'yes' },
        { status: 'no' }, // 4 sim / 5 = 80%
      ],
      workoutPlanned: true,
      workout: { status: 'yes' }, // 100
      cardioPlanned: false, // N/A
      waterAmountMl: 2700,
      waterTargetMl: 3000, // 2700/3000 = 90%
      sleep: { sleep_minutes: 360 }, // 360 / 480 = 75%
      sleepIdealMinutes: 480,
    })

    expect(scoreDetail.food.score).toBe(80)
    expect(scoreDetail.workout.score).toBe(100)
    expect(scoreDetail.cardio.applicable).toBe(false)
    expect(scoreDetail.water.score).toBe(90)
    expect(scoreDetail.sleep.score).toBe(75)
    expect(scoreDetail.totalScore).toBe(85)
  })

  // Seção 37-40: Dia Invictus & XP Diário
  it('seção 37-40: concede XP correto para check-in, score e bônus Invictus', () => {
    // Score 85, Dia Invictus
    const isInvictus = checkInvictusDay(85, true, true)
    expect(isInvictus).toBe(true)

    // Check-in (10) + floor(85 * 0.5 = 42) + Invictus (20) = 72 XP
    const xp = calculateDailyXp(85, isInvictus, true)
    expect(xp).toBe(72)

    // Score 76 (abaixo de 80, não é Invictus)
    const isInvictusLow = checkInvictusDay(76, true, true)
    expect(isInvictusLow).toBe(false)
    // 10 + floor(76 * 0.5 = 38) + 0 = 48 XP
    expect(calculateDailyXp(76, false, true)).toBe(48)
  })

  // Seção 41-42: Níveis e Títulos
  it('seção 41-42: calcula progressão de níveis e títulos com base no XP acumulado', () => {
    // Nível 1: 0 a 99 XP
    const nv1 = calculateLevelFromXp(50)
    expect(nv1.level).toBe(1)
    expect(nv1.title).toBe('Recruta')
    expect(nv1.nextLevelXpRequirement).toBe(100)

    // Nível 2: 100 XP -> Nível 2 precisa de mais 125 XP para o nível 3
    const nv2 = calculateLevelFromXp(100)
    expect(nv2.level).toBe(2)
    expect(nv2.title).toBe('Recruta')
    expect(nv2.nextLevelXpRequirement).toBe(125)

    // Nível 5+: Discípulo (100 + 125 + 150 + 175 = 550 XP)
    const nv5 = calculateLevelFromXp(550)
    expect(nv5.level).toBe(5)
    expect(nv5.title).toBe('Discípulo')

    // Nível 12: Guerreiro
    const nv12 = calculateLevelFromXp(2500)
    expect(nv12.level).toBeGreaterThanOrEqual(10)
    expect(nv12.level).toBeLessThan(20)
    expect(nv12.title).toBe('Guerreiro')
  })

  // Seção 43-44: Streak e Consistência 14 Dias
  it('seção 43-44: calcula streak de registros e consistência dos últimos 14 dias', () => {
    const today = new Date('2026-09-15T12:00:00Z')
    const completedDays = [
      '2026-09-15',
      '2026-09-14',
      '2026-09-13',
      '2026-09-12',
      '2026-09-10', // quebrou no dia 11
    ]

    const streak = calculateStreak(completedDays, today)
    expect(streak).toBe(4) // 15, 14, 13, 12

    const invictusDays = ['2026-09-15', '2026-09-14', '2026-09-12']
    const consistency = calculateConsistency14(invictusDays, today)
    expect(consistency.invictusCount).toBe(3)
    expect(consistency.label).toBe('3/14 dias consistentes')
  })

  // Seção 52: Ciclo Semanal Terça -> Segunda
  it('seção 52: calcula limites do ciclo semanal de terça-feira a segunda-feira', () => {
    // 15/09/2026 é uma terça-feira
    const bounds = getWeekCycleBounds('2026-09-15', 2)
    expect(bounds.startStr).toBe('2026-09-15')
    expect(bounds.endStr).toBe('2026-09-21') // segunda-feira seguinte
    expect(bounds.label).toBe('15/09/2026 a 21/09/2026')

    // 18/09/2026 (sexta-feira da mesma semana)
    const boundsFriday = getWeekCycleBounds('2026-09-18', 2)
    expect(boundsFriday.startStr).toBe('2026-09-15')
    expect(boundsFriday.endStr).toBe('2026-09-21')
  })
})
