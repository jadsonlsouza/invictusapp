/**
 * Motor Central de Cálculos do Diário Invictus
 * Implementa 100% das fórmulas da planilha e regras de gamificação.
 */

import { fortalezaDate } from '@/lib/domain/plans'

export type MealStatus = 'yes' | 'partial' | 'no' | 'free_meal' | 'not_applicable'

export interface MealRecord {
  status: MealStatus
  notes?: string | null
}

export type WorkoutStatus = 'yes' | 'no' | 'off'

export interface WorkoutRecord {
  status: WorkoutStatus
  duration_minutes?: number | null
  intensity?: 'light' | 'moderate' | 'intense' | null
  muscle_groups?: string[]
}

export interface CardioRecord {
  performed: boolean
  duration_minutes?: number | null
  activity_type?: string | null
  intensity?: 'light' | 'moderate' | 'intense' | null
}

export interface WaterRecord {
  amount_ml: number
}

export interface SleepRecord {
  sleep_minutes?: number | null
  sleep_score?: number | null // 0-100
  notes?: string | null
}

export interface DayPillarsInput {
  date: string // YYYY-MM-DD
  meals?: MealRecord[]
  workout?: WorkoutRecord | null
  workoutPlanned?: boolean // is workout planned today according to schedule?
  workoutRestPlanned?: boolean // is it a planned rest day?
  cardio?: CardioRecord | null
  cardioPlanned?: boolean // is cardio planned today?
  cardioPlannedDuration?: number // planned duration for today
  waterAmountMl?: number
  waterTargetMl?: number
  sleep?: SleepRecord | null
  sleepIdealMinutes?: number
}

/**
 * 13 & 14. Cálculo Oficial de Cumprimento Alimentar (Planilha)
 * Denominador: total refeições ativas - 'not_applicable' - 'free_meal'
 * Numerador: 'yes' (parcial é 0% nesta métrica oficial)
 */
export function calculateFoodCompliance(meals: MealRecord[]): number | null {
  if (!meals || meals.length === 0) return null

  let yesCount = 0
  let excludedCount = 0

  for (const meal of meals) {
    if (meal.status === 'yes') {
      yesCount++
    } else if (meal.status === 'not_applicable' || meal.status === 'free_meal') {
      excludedCount++
    }
  }

  const denominator = meals.length - excludedCount
  if (denominator <= 0) return null

  return (yesCount / denominator) * 100
}

/**
 * 15. Score Alimentar da Gamificação
 * Sim = 1, Parcial = 0.5, Não = 0, Refeição livre = excluído, Não se aplica = excluído
 */
export function calculateFoodGameScore(meals: MealRecord[]): number | null {
  if (!meals || meals.length === 0) return null

  let points = 0
  let excludedCount = 0

  for (const meal of meals) {
    if (meal.status === 'yes') {
      points += 1
    } else if (meal.status === 'partial') {
      points += 0.5
    } else if (meal.status === 'not_applicable' || meal.status === 'free_meal') {
      excludedCount++
    }
  }

  const applicable = meals.length - excludedCount
  if (applicable <= 0) return null

  return (points / applicable) * 100
}

/**
 * 17-20. Cálculos de Treino
 * Dias de treino = COUNT(status == 'yes')
 * Duração média = SUM(duracao onde status == 'yes') / COUNT(treinos realizados)
 * OFF é descanso planejado: nunca penaliza, nunca subtrai.
 */
export function calculateWorkoutMetrics(workouts: (WorkoutRecord | null | undefined)[]) {
  let trainingDays = 0
  let totalDuration = 0
  let sessionsWithDuration = 0

  for (const w of workouts) {
    if (w && w.status === 'yes') {
      trainingDays++
      if (typeof w.duration_minutes === 'number' && w.duration_minutes > 0) {
        totalDuration += w.duration_minutes
        sessionsWithDuration++
      }
    }
  }

  const averageDuration = sessionsWithDuration > 0 ? Math.round(totalDuration / sessionsWithDuration) : null

  return {
    trainingDays,
    totalDuration,
    averageDuration,
  }
}

/**
 * 21-23. Cálculos de Cardio
 * Dias = COUNT(performed == true)
 * Duração total = SUM(duration_minutes)
 * Média de duração = AVG(duration_minutes)
 */
export function calculateCardioMetrics(cardios: (CardioRecord | null | undefined)[], weeklyTargetMinutes = 180) {
  let activeDays = 0
  let totalMinutes = 0
  let sessionsWithDuration = 0

  for (const c of cardios) {
    if (c && c.performed) {
      activeDays++
      if (typeof c.duration_minutes === 'number' && c.duration_minutes > 0) {
        totalMinutes += c.duration_minutes
        sessionsWithDuration++
      }
    }
  }

  const averageDuration = sessionsWithDuration > 0 ? Math.round(totalMinutes / sessionsWithDuration) : null
  const goalReached = totalMinutes >= weeklyTargetMinutes

  return {
    activeDays,
    totalMinutes,
    averageDuration,
    goalReached,
  }
}

/**
 * 24-26. Cálculos de Água
 * Diário: consumido / meta
 * Semanal: AVG apenas entre dias com consumo > 0
 */
export function calculateWaterDaily(consumedMl: number, targetMl = 3000) {
  const safeTarget = targetMl > 0 ? targetMl : 3000
  const percentage = safeTarget > 0 ? (consumedMl / safeTarget) * 100 : 0
  const goalReached = consumedMl >= safeTarget
  const visualProgress = Math.min(percentage / 100, 1)

  return {
    consumedMl,
    targetMl: safeTarget,
    percentage,
    goalReached,
    visualProgress,
  }
}

export function calculateWaterWeeklyAverage(dailyAmounts: (number | null | undefined)[]): number | null {
  const validAmounts = dailyAmounts.filter((amount): amount is number => typeof amount === 'number' && amount > 0)
  if (validAmounts.length === 0) return null

  const sum = validAmounts.reduce((acc, curr) => acc + curr, 0)
  return Math.round(sum / validAmounts.length)
}

/**
 * 27-31. Cálculos de Sono
 * Classificação:
 * < 420 min -> 'Abaixo do recomendado'
 * 420 a 479 min -> 'Aceitável'
 * >= 480 min -> 'Adequado'
 * Nota: round(score / 10) (ex: 82 -> 8)
 * Resumo semanal de notas: AVG(nota) (sem dividir por 10 de novo)
 */
export type SleepEvaluation = 'below_recommended' | 'acceptable' | 'adequate'

export function calculateSleepEvaluation(sleepMinutes: number | null | undefined): SleepEvaluation | null {
  if (typeof sleepMinutes !== 'number' || sleepMinutes < 0) return null
  if (sleepMinutes < 420) return 'below_recommended'
  if (sleepMinutes < 480) return 'acceptable'
  return 'adequate'
}

export function calculateSleepEvaluationLabel(evaluation: SleepEvaluation | null): string {
  if (!evaluation) return 'Sem registro'
  switch (evaluation) {
    case 'below_recommended':
      return 'Abaixo do recomendado'
    case 'acceptable':
      return 'Aceitável'
    case 'adequate':
      return 'Adequado'
  }
}

export function calculateSleepNote(score: number | null | undefined): number | null {
  if (typeof score !== 'number' || score < 0) return null
  return Math.min(10, Math.max(0, Math.round(score / 10)))
}

export function calculateSleepWeeklyMetrics(sleeps: (SleepRecord | null | undefined)[]) {
  const validMinutes = sleeps
    .map(s => s?.sleep_minutes)
    .filter((m): m is number => typeof m === 'number' && m >= 0)

  const validScores = sleeps
    .map(s => s?.sleep_score)
    .filter((s): s is number => typeof s === 'number' && s >= 0)

  const validNotes = validScores.map(score => calculateSleepNote(score)!).filter((n): n is number => n !== null)

  const averageMinutes = validMinutes.length > 0 ? Math.round(validMinutes.reduce((a, b) => a + b, 0) / validMinutes.length) : null
  const averageScore = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length) : null
  const averageNote = validNotes.length > 0 ? Number((validNotes.reduce((a, b) => a + b, 0) / validNotes.length).toFixed(1)) : null

  return {
    averageMinutes,
    averageScore,
    averageNote,
  }
}

/**
 * 33-36. Score do Dia & Redistribuição Proporcional de Pesos
 * Pesos padrão: Alimentação 30, Treino 20, Cardio 15, Água 15, Sono 20 (Total = 100)
 */
export interface PillarScoreDetail {
  food: { score: number; weight: number; applicable: boolean }
  workout: { score: number; weight: number; applicable: boolean }
  cardio: { score: number; weight: number; applicable: boolean }
  water: { score: number; weight: number; applicable: boolean }
  sleep: { score: number; weight: number; applicable: boolean }
  totalScore: number
}

export function calculateDailyScore(input: DayPillarsInput): PillarScoreDetail {
  // 1. Alimentação (Peso 30)
  let foodScore = 0
  let foodApplicable = false
  if (input.meals && input.meals.length > 0) {
    const gameScore = calculateFoodGameScore(input.meals)
    if (gameScore !== null) {
      foodScore = Math.min(100, Math.max(0, gameScore))
      foodApplicable = true
    }
  }

  // 2. Treino (Peso 20)
  let workoutScore = 0
  let workoutApplicable = false
  if (input.workoutPlanned) {
    // Dia com treino planejado
    workoutApplicable = true
    workoutScore = input.workout?.status === 'yes' ? 100 : 0
  } else if (input.workoutRestPlanned) {
    // Dia com descanso planejado
    workoutApplicable = true
    // Se respeitou o descanso (off) ou treinou (não penaliza, máx 100)
    workoutScore = 100
  } else if (input.workout) {
    // Treino preenchido sem planejamento formal
    workoutApplicable = true
    workoutScore = input.workout.status === 'yes' ? 100 : input.workout.status === 'off' ? 100 : 0
  }

  // 3. Cardio (Peso 15)
  let cardioScore = 0
  let cardioApplicable = false
  if (input.cardioPlanned && input.cardioPlannedDuration && input.cardioPlannedDuration > 0) {
    cardioApplicable = true
    const duration = input.cardio?.performed && input.cardio.duration_minutes ? input.cardio.duration_minutes : 0
    cardioScore = Math.min(100, Math.round((duration / input.cardioPlannedDuration) * 100))
  } else if (input.cardio?.performed && input.cardio.duration_minutes && input.cardio.duration_minutes > 0) {
    // Se fez cardio mesmo sem planejado diário, pode contar se desejar, senão é N/A
    cardioApplicable = true
    cardioScore = 100
  }

  // 4. Água (Peso 15)
  let waterScore = 0
  let waterApplicable = false
  if (typeof input.waterAmountMl === 'number') {
    waterApplicable = true
    const target = input.waterTargetMl && input.waterTargetMl > 0 ? input.waterTargetMl : 3000
    waterScore = Math.min(100, Math.round((input.waterAmountMl / target) * 100))
  }

  // 5. Sono (Peso 20)
  let sleepScore = 0
  let sleepApplicable = false
  if (input.sleep && typeof input.sleep.sleep_minutes === 'number' && input.sleep.sleep_minutes >= 0) {
    sleepApplicable = true
    const ideal = input.sleepIdealMinutes && input.sleepIdealMinutes > 0 ? input.sleepIdealMinutes : 480
    sleepScore = Math.min(100, Math.round((input.sleep.sleep_minutes / ideal) * 100))
  }

  // Pesos padrão
  const standardWeights = {
    food: 30,
    workout: 20,
    cardio: 15,
    water: 15,
    sleep: 20,
  }

  let weightedSum = 0
  let totalApplicableWeights = 0

  if (foodApplicable) {
    weightedSum += foodScore * standardWeights.food
    totalApplicableWeights += standardWeights.food
  }
  if (workoutApplicable) {
    weightedSum += workoutScore * standardWeights.workout
    totalApplicableWeights += standardWeights.workout
  }
  if (cardioApplicable) {
    weightedSum += cardioScore * standardWeights.cardio
    totalApplicableWeights += standardWeights.cardio
  }
  if (waterApplicable) {
    weightedSum += waterScore * standardWeights.water
    totalApplicableWeights += standardWeights.water
  }
  if (sleepApplicable) {
    weightedSum += sleepScore * standardWeights.sleep
    totalApplicableWeights += standardWeights.sleep
  }

  const finalScore = totalApplicableWeights > 0 ? Math.round(weightedSum / totalApplicableWeights) : 0

  return {
    food: { score: Math.round(foodScore), weight: standardWeights.food, applicable: foodApplicable },
    workout: { score: Math.round(workoutScore), weight: standardWeights.workout, applicable: workoutApplicable },
    cardio: { score: Math.round(cardioScore), weight: standardWeights.cardio, applicable: cardioApplicable },
    water: { score: Math.round(waterScore), weight: standardWeights.water, applicable: waterApplicable },
    sleep: { score: Math.round(sleepScore), weight: standardWeights.sleep, applicable: sleepApplicable },
    totalScore: finalScore,
  }
}

/**
 * 37-38. Dia Invictus
 * daily_score >= 80 && todos pilares aplicáveis preenchidos && dia finalizado
 */
export function checkInvictusDay(dailyScore: number, allApplicableFilled: boolean, dayCompleted: boolean): boolean {
  return dailyScore >= 80 && allApplicableFilled && dayCompleted
}

/**
 * 39. XP Diário
 * Check-in: +10 XP
 * Score: floor(daily_score * 0.5) (máx 50)
 * Dia Invictus: +20 XP
 * Total máx: 80 XP/dia
 */
export function calculateDailyXp(dailyScore: number, isInvictusDay: boolean, dayCompleted: boolean): number {
  if (!dayCompleted) return 0
  const checkInXp = 10
  const scoreXp = Math.min(50, Math.floor(dailyScore * 0.5))
  const invictusXp = isInvictusDay ? 20 : 0
  return checkInXp + scoreXp + invictusXp
}

/**
 * 41-42. Níveis e Títulos
 * XP para passar do nível L para L+1: 100 + 25 * (L - 1)
 * Nível 1 -> 2: 100 XP
 * Nível 2 -> 3: 125 XP
 * Nível 3 -> 4: 150 XP
 */
export interface LevelInfo {
  level: number
  title?: string
  currentLevelXp: number
  nextLevelXpRequirement: number
  progressPercent: number
  totalXp: number
}

export function getTitleForLevel(level: number): string {
  return `Nível ${level}`
}

export function calculateLevelFromXp(totalXp: number): LevelInfo {
  let safeXp = Math.max(0, totalXp)
  let level = 1

  while (true) {
    const requiredForNext = 100 + 25 * (level - 1)
    if (safeXp >= requiredForNext) {
      safeXp -= requiredForNext
      level++
    } else {
      const progressPercent = Math.min(100, Math.round((safeXp / requiredForNext) * 100))
      return {
        level,
        title: `Nível ${level}`,
        currentLevelXp: safeXp,
        nextLevelXpRequirement: requiredForNext,
        progressPercent,
        totalXp,
      }
    }
  }
}

/**
 * 43. Streak de Registros
 * Conta dias consecutivos com finalização até hoje ou ontem.
 */
export function calculateStreak(completedDates: string[], referenceDate: Date | string = new Date()): number {
  if (!completedDates || completedDates.length === 0) return 0

  const sortedDates = Array.from(new Set(completedDates)).sort().reverse()
  const todayStr = typeof referenceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
    ? referenceDate
    : fortalezaDate(typeof referenceDate === 'string' ? new Date(referenceDate) : referenceDate)

  const refDateObj = new Date(`${todayStr}T12:00:00Z`)
  const yesterday = new Date(refDateObj)
  yesterday.setUTCDate(yesterday.getUTCDate() - 1)
  const yesterdayStr = yesterday.toISOString().slice(0, 10)

  let startIndex = -1
  if (sortedDates.includes(todayStr)) {
    startIndex = sortedDates.indexOf(todayStr)
  } else if (sortedDates.includes(yesterdayStr)) {
    startIndex = sortedDates.indexOf(yesterdayStr)
  } else {
    return 0
  }

  let streak = 1
  let currentExpected = new Date(`${sortedDates[startIndex]}T12:00:00Z`)

  for (let i = startIndex + 1; i < sortedDates.length; i++) {
    currentExpected.setUTCDate(currentExpected.getUTCDate() - 1)
    const expectedStr = currentExpected.toISOString().slice(0, 10)
    if (sortedDates[i] === expectedStr) {
      streak++
    } else {
      break
    }
  }

  return streak
}

/**
 * 44. Consistência dos Últimos 14 Dias
 */
export function calculateConsistency14(invictusDays: string[], referenceDate: Date | string = new Date()): { invictusCount: number; totalDays: number; label: string } {
  const datesSet = new Set(invictusDays)
  let count = 0
  const refDateStr = typeof referenceDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(referenceDate)
    ? referenceDate
    : fortalezaDate(typeof referenceDate === 'string' ? new Date(referenceDate) : referenceDate)

  for (let i = 0; i < 14; i++) {
    const d = new Date(`${refDateStr}T12:00:00Z`)
    d.setUTCDate(d.getUTCDate() - i)
    const str = d.toISOString().slice(0, 10)
    if (datesSet.has(str)) {
      count++
    }
  }

  return {
    invictusCount: count,
    totalDays: 14,
    label: `${count}/14 dias consistentes`,
  }
}

/**
 * 52-54. Ciclo Semanal: Terça-feira -> Segunda-feira (Padrão)
 * 0 = Domingo, 1 = Segunda, 2 = Terça, ..., 6 = Sábado
 */
export function getWeekCycleBounds(dateInput: Date | string, weekStartDay = 2): { start: Date; end: Date; startStr: string; endStr: string; label: string } {
  const d = typeof dateInput === 'string' ? new Date(`${dateInput}T12:00:00Z`) : new Date(dateInput)
  const dayOfWeek = d.getUTCDay()

  // Quantos dias subtrair para chegar na última terça-feira
  const diff = (dayOfWeek - weekStartDay + 7) % 7
  const start = new Date(d)
  start.setUTCDate(start.getUTCDate() - diff)

  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 6)

  const startStr = start.toISOString().slice(0, 10)
  const endStr = end.toISOString().slice(0, 10)

  const formatBr = (iso: string) => {
    const [y, m, day] = iso.split('-')
    return `${day}/${m}/${y}`
  }

  return {
    start,
    end,
    startStr,
    endStr,
    label: `${formatBr(startStr)} a ${formatBr(endStr)}`,
  }
}

/**
 * Formatação amigável para minutos de sono: "7h 35min"
 */
export function formatSleepMinutes(minutes: number | null | undefined): string {
  if (typeof minutes !== 'number' || isNaN(minutes) || minutes <= 0) return '-'
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  return `${h}h ${m < 10 ? '0' : ''}${m}min`
}

/**
 * 62 & 102. Média Geral do Período
 * Ignora valores null
 */
export function calculatePeriodAverage(values: (number | null | undefined)[]): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !isNaN(v))
  if (valid.length === 0) return null
  const sum = valid.reduce((a, b) => a + b, 0)
  return Number((sum / valid.length).toFixed(1))
}
