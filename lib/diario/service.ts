import { SupabaseClient } from '@supabase/supabase-js'
import {
  calculateDailyScore,
  calculateDailyXp,
  calculateFoodCompliance,
  calculateFoodGameScore,
  calculateWorkoutMetrics,
  calculateCardioMetrics,
  calculateWaterDaily,
  calculateWaterWeeklyAverage,
  calculateSleepEvaluation,
  calculateSleepNote,
  calculateSleepWeeklyMetrics,
  calculateLevelFromXp,
  calculateStreak,
  calculateConsistency14,
  getWeekCycleBounds,
  calculatePeriodAverage,
  MealRecord,
  WorkoutRecord,
  CardioRecord,
  SleepRecord,
  checkInvictusDay,
} from './calculations'
import { currentPlan, recordPlanStatus } from '@/lib/insights/patients'

export interface UserGoal {
  id: string
  user_id: string
  valid_from: string
  valid_until: string | null
  food_compliance_target_percent: number
  workout_weekly_target: number
  workout_target_duration_minutes: number
  cardio_weekly_target_minutes: number
  cardio_weekly_target_sessions: number
  water_daily_target_ml: number
  sleep_min_minutes: number
  sleep_ideal_minutes: number
}

export interface MealDef {
  id: string
  name: string
  display_order: number
  is_active: boolean
}

export interface WorkoutScheduleItem {
  weekday: number
  type: 'training' | 'rest'
  planned_duration_minutes: number
}

export interface CardioScheduleItem {
  weekday: number
  planned: boolean
  planned_duration_minutes: number
}

const DEFAULT_MEALS = [
  { name: 'Café da Manhã', display_order: 0 },
  { name: 'Lanche da Manhã', display_order: 1 },
  { name: 'Almoço', display_order: 2 },
  { name: 'Lanche da Tarde', display_order: 3 },
  { name: 'Jantar', display_order: 4 },
  { name: 'Ceia', display_order: 5 },
]

/**
 * Carrega a versão ativa das metas do paciente
 */
export async function getUserGoals(supabase: SupabaseClient, userId: string): Promise<UserGoal | null> {
  const { data, error } = await supabase
    .from('goal_versions')
    .select('*')
    .eq('user_id', userId)
    .is('valid_until', null)
    .order('valid_from', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !data) return null
  return data as UserGoal
}

/**
 * Carrega ou inicializa as refeições do paciente
 */
export async function getMealDefinitions(supabase: SupabaseClient, userId: string): Promise<MealDef[]> {
  const { data: existing, error } = await supabase
    .from('meal_definitions')
    .select('*')
    .eq('user_id', userId)
    .order('display_order', { ascending: true })

  if (!error && existing && existing.length > 0) {
    return existing as MealDef[]
  }

  // Inicializa com as 6 refeições padrão caso ainda não existam
  const toInsert = DEFAULT_MEALS.map(m => ({
    user_id: userId,
    name: m.name,
    display_order: m.display_order,
    is_active: true,
  }))

  const { data: inserted } = await supabase
    .from('meal_definitions')
    .insert(toInsert)
    .select()
    .order('display_order', { ascending: true })

  return (inserted as MealDef[]) || []
}

/**
 * Carrega cronogramas de treino e cardio
 */
export async function getSchedules(supabase: SupabaseClient, userId: string) {
  const [workoutRes, cardioRes] = await Promise.all([
    supabase.from('workout_schedule').select('*').eq('user_id', userId),
    supabase.from('cardio_schedule').select('*').eq('user_id', userId),
  ])

  return {
    workoutSchedule: (workoutRes.data || []) as WorkoutScheduleItem[],
    cardioSchedule: (cardioRes.data || []) as CardioScheduleItem[],
  }
}

/**
 * Carrega os dados diários do paciente para uma data específica
 */
export async function getDailyData(supabase: SupabaseClient, userId: string, dateStr: string) {
  const mealsDef = await getMealDefinitions(supabase, userId)
  const goals = await getUserGoals(supabase, userId)
  const schedules = await getSchedules(supabase, userId)

  // Obtém o log do dia
  const { data: dailyLog } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('date', dateStr)
    .maybeSingle()

  let mealLogs: any[] = []
  let workoutLog: any = null
  let cardioLog: any = null
  let waterLogs: any[] = []
  let sleepLog: any = null

  if (dailyLog?.id) {
    const [mealsRes, workoutRes, cardioRes, waterRes, sleepRes] = await Promise.all([
      supabase.from('meal_logs').select('*').eq('daily_log_id', dailyLog.id),
      supabase.from('workout_logs').select('*').eq('daily_log_id', dailyLog.id).maybeSingle(),
      supabase.from('cardio_logs').select('*').eq('daily_log_id', dailyLog.id).maybeSingle(),
      supabase.from('water_logs').select('*').eq('daily_log_id', dailyLog.id).order('logged_at', { ascending: true }),
      supabase.from('sleep_logs').select('*').eq('daily_log_id', dailyLog.id).maybeSingle(),
    ])

    mealLogs = mealsRes.data || []
    workoutLog = workoutRes.data || null
    cardioLog = cardioRes.data || null
    waterLogs = waterRes.data || []
    sleepLog = sleepRes.data || null
  }

  // Dia da semana para checar schedules (0 = domingo, 1 = segunda, etc.)
  const parsedDate = new Date(`${dateStr}T12:00:00Z`)
  const weekday = parsedDate.getUTCDay()

  const workoutScheduleDay = schedules.workoutSchedule.find(s => s.weekday === weekday)
  const cardioScheduleDay = schedules.cardioSchedule.find(s => s.weekday === weekday)

  const workoutPlanned = workoutScheduleDay ? workoutScheduleDay.type === 'training' : false
  const workoutRestPlanned = workoutScheduleDay ? workoutScheduleDay.type === 'rest' : false
  const cardioPlanned = cardioScheduleDay ? cardioScheduleDay.planned : false
  const cardioPlannedDuration = cardioScheduleDay?.planned_duration_minutes || 30

  // Água total do dia
  const waterConsumedMl = waterLogs.reduce((acc, curr) => acc + (curr.amount_ml || 0), 0)

  // Mapeia refeições ativas e seus status atuais
  const mappedMeals = mealsDef
    .filter(m => m.is_active)
    .map(def => {
      const log = mealLogs.find(l => l.meal_definition_id === def.id)
      return {
        id: def.id,
        name: def.name,
        display_order: def.display_order,
        status: (log?.status as any) || null,
        notes: log?.notes || '',
      }
    })

  // Calcula scores em tempo real
  const foodCompliance = calculateFoodCompliance(mappedMeals.filter(m => m.status))
  const foodGameScore = calculateFoodGameScore(mappedMeals.filter(m => m.status))

  const scoreDetails = calculateDailyScore({
    date: dateStr,
    meals: mappedMeals.filter(m => m.status),
    workout: workoutLog,
    workoutPlanned,
    workoutRestPlanned,
    cardio: cardioLog,
    cardioPlanned,
    cardioPlannedDuration,
    waterAmountMl: waterConsumedMl,
    waterTargetMl: goals?.water_daily_target_ml || 3000,
    sleep: sleepLog,
    sleepIdealMinutes: goals?.sleep_ideal_minutes || 480,
  })

  return {
    date: dateStr,
    goals,
    dailyLog,
    meals: mappedMeals,
    workoutLog,
    workoutPlanned,
    workoutRestPlanned,
    cardioLog,
    cardioPlanned,
    cardioPlannedDuration,
    waterLogs,
    waterConsumedMl,
    sleepLog,
    foodCompliance,
    foodGameScore,
    scoreDetails,
    isFinalized: !!dailyLog?.finalized_at,
  }
}

/**
 * Garante a criação do daily_log e retorna seu ID
 */
export async function ensureDailyLog(supabase: SupabaseClient, userId: string, dateStr: string): Promise<string> {
  const { data: existing } = await supabase
    .from('daily_logs')
    .select('id')
    .eq('user_id', userId)
    .eq('date', dateStr)
    .maybeSingle()

  if (existing?.id) return existing.id

  const { data: created, error } = await supabase
    .from('daily_logs')
    .upsert({ user_id: userId, date: dateStr }, { onConflict: 'user_id,date' })
    .select('id')
    .single()

  if (error || !created) {
    const { data: retry } = await supabase
      .from('daily_logs')
      .select('id')
      .eq('user_id', userId)
      .eq('date', dateStr)
      .maybeSingle()
    if (retry?.id) return retry.id
    console.error('Error in ensureDailyLog:', error)
    throw new Error('Não foi possível inicializar o dia.')
  }
  return created.id
}

/**
 * Adiciona água rapidamente e recalcula
 */
export async function quickAddWater(supabase: SupabaseClient, userId: string, dateStr: string, amountMl: number) {
  const dailyLogId = await ensureDailyLog(supabase, userId, dateStr)

  await supabase.from('water_logs').insert({
    daily_log_id: dailyLogId,
    user_id: userId,
    amount_ml: amountMl,
  })

  // Atualiza score diário
  await recalculateDailyScore(supabase, userId, dateStr)
}

/**
 * Desfaz o último lançamento de água do dia
 */
export async function undoLastWater(supabase: SupabaseClient, userId: string, dateStr: string) {
  const { data: dailyLog } = await supabase
    .from('daily_logs')
    .select('id')
    .eq('user_id', userId)
    .eq('date', dateStr)
    .maybeSingle()

  if (!dailyLog?.id) return

  const { data: lastWater } = await supabase
    .from('water_logs')
    .select('id')
    .eq('daily_log_id', dailyLog.id)
    .order('logged_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (lastWater?.id) {
    await supabase.from('water_logs').delete().eq('id', lastWater.id)
    await recalculateDailyScore(supabase, userId, dateStr)
  }
}

/**
 * Salva os pilares diários (Alimentação, Treino, Cardio, Sono)
 */
export async function saveDailyPillars(
  supabase: SupabaseClient,
  userId: string,
  dateStr: string,
  data: {
    meals?: { meal_definition_id: string; status: string; notes?: string }[]
    workout?: { status: string; duration_minutes?: number | null; intensity?: string; muscle_groups?: string[]; notes?: string }
    cardio?: { performed: boolean; duration_minutes?: number | null; activity_type?: string; intensity?: string; notes?: string }
    sleep?: { sleep_minutes?: number | null; sleep_score?: number | null; notes?: string }
  }
) {
  const dailyLogId = await ensureDailyLog(supabase, userId, dateStr)

  // 1. Refeições
  if (data.meals && data.meals.length > 0) {
    for (const meal of data.meals) {
      if (meal.status) {
        await supabase.from('meal_logs').upsert(
          {
            daily_log_id: dailyLogId,
            user_id: userId,
            meal_definition_id: meal.meal_definition_id,
            status: meal.status,
            notes: meal.notes || null,
          },
          { onConflict: 'daily_log_id,meal_definition_id' }
        )
      }
    }
  }

  // 2. Treino
  if (data.workout) {
    await supabase.from('workout_logs').upsert(
      {
        daily_log_id: dailyLogId,
        user_id: userId,
        status: data.workout.status,
        duration_minutes: data.workout.duration_minutes || null,
        intensity: data.workout.intensity || null,
        muscle_groups: data.workout.muscle_groups || [],
        notes: data.workout.notes || null,
      },
      { onConflict: 'daily_log_id' }
    )
  }

  // 3. Cardio
  if (data.cardio) {
    await supabase.from('cardio_logs').upsert(
      {
        daily_log_id: dailyLogId,
        user_id: userId,
        performed: data.cardio.performed,
        duration_minutes: data.cardio.duration_minutes || null,
        activity_type: data.cardio.activity_type || null,
        intensity: data.cardio.intensity || null,
        notes: data.cardio.notes || null,
      },
      { onConflict: 'daily_log_id' }
    )
  }

  // 4. Sono
  if (data.sleep) {
    const minutes = data.sleep.sleep_minutes
    const score = data.sleep.sleep_score
    const evaluation = calculateSleepEvaluation(minutes)
    const note = calculateSleepNote(score)

    await supabase.from('sleep_logs').upsert(
      {
        daily_log_id: dailyLogId,
        user_id: userId,
        sleep_minutes: minutes ?? null,
        sleep_score: score ?? null,
        sleep_note: note ?? null,
        sleep_evaluation: evaluation ?? null,
        notes: data.sleep.notes || null,
      },
      { onConflict: 'daily_log_id' }
    )
  }

  await recalculateDailyScore(supabase, userId, dateStr)
}

/**
 * Recalcula e persiste o Score do Dia em daily_logs
 */
export async function recalculateDailyScore(supabase: SupabaseClient, userId: string, dateStr: string) {
  const dailyData = await getDailyData(supabase, userId, dateStr)
  if (!dailyData.dailyLog?.id) return

  const score = dailyData.scoreDetails.totalScore

  // Checa se está finalizado para recalcular XP
  let xp = 0
  let isInvictus = false

  if (dailyData.dailyLog.finalized_at) {
    isInvictus = checkInvictusDay(score, true, true)
    xp = calculateDailyXp(score, isInvictus, true)

    // Atualiza evento no ledger de XP idempotente
    await supabase.from('xp_events').upsert(
      {
        user_id: userId,
        source_type: 'daily_completion',
        source_id: dailyData.dailyLog.id,
        amount: xp,
        description: `Check-in Diário Invictus (${dateStr})`,
      },
      { onConflict: 'user_id,source_type,source_id' }
    )
  }

  await supabase
    .from('daily_logs')
    .update({
      daily_score: score,
      daily_xp: xp,
      is_invictus_day: isInvictus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', dailyData.dailyLog.id)
}

/**
 * Finaliza o dia: calcula score, XP, Dia Invictus, badges e missões
 */
export async function finalizeDay(supabase: SupabaseClient, userId: string, dateStr: string) {
  const dailyData = await getDailyData(supabase, userId, dateStr)
  const dailyLogId = await ensureDailyLog(supabase, userId, dateStr)

  const score = dailyData.scoreDetails.totalScore
  const isInvictus = checkInvictusDay(score, true, true)
  const xp = calculateDailyXp(score, isInvictus, true)

  // 1. Atualiza daily_logs
  await supabase
    .from('daily_logs')
    .update({
      finalized_at: new Date().toISOString(),
      daily_score: score,
      daily_xp: xp,
      is_invictus_day: isInvictus,
      updated_at: new Date().toISOString(),
    })
    .eq('id', dailyLogId)

  // 2. Registra no ledger de XP (Idempotente)
  await supabase.from('xp_events').upsert(
    {
      user_id: userId,
      source_type: 'daily_completion',
      source_id: dailyLogId,
      amount: xp,
      description: `Check-in Diário Invictus (${dateStr})`,
    },
    { onConflict: 'user_id,source_type,source_id' }
  )

  // 3. Avalia conquistas e missões
  await evaluateAchievements(supabase, userId)
  await evaluateWeeklyMissions(supabase, userId, dateStr)

  return {
    score,
    xp,
    isInvictus,
  }
}

/**
 * Reabre um dia finalizado sem apagar o histórico
 */
export async function reopenDay(supabase: SupabaseClient, userId: string, dateStr: string) {
  await supabase
    .from('daily_logs')
    .update({ finalized_at: null })
    .eq('user_id', userId)
    .eq('date', dateStr)

  await recalculateDailyScore(supabase, userId, dateStr)
}

/**
 * Carrega progresso geral do usuário (XP, Nível, Título, Streak, Consistência)
 */
export async function getUserProgress(supabase: SupabaseClient, userId: string) {
  const [xpRes, logsRes] = await Promise.all([
    supabase.from('xp_events').select('amount').eq('user_id', userId),
    supabase.from('daily_logs').select('date, finalized_at, is_invictus_day').eq('user_id', userId),
  ])

  const totalXp = (xpRes.data || []).reduce((acc, curr) => acc + (curr.amount || 0), 0)
  const levelInfo = calculateLevelFromXp(totalXp)

  const allLogs = logsRes.data || []
  const finalizedDates = allLogs.filter(l => l.finalized_at).map(l => l.date)
  const invictusDates = allLogs.filter(l => l.is_invictus_day).map(l => l.date)

  const streak = calculateStreak(finalizedDates)
  const consistency14 = calculateConsistency14(invictusDates)

  return {
    totalXp,
    levelInfo,
    streak,
    consistency14,
    totalInvictusDays: invictusDates.length,
    totalFinalizedDays: finalizedDates.length,
  }
}

/**
 * Avalia e desbloqueia conquistas automaticamente
 */
export async function evaluateAchievements(supabase: SupabaseClient, userId: string) {
  const [achievementsRes, userAchRes, progress] = await Promise.all([
    supabase.from('achievements').select('*'),
    supabase.from('user_achievements').select('achievement_id').eq('user_id', userId),
    getUserProgress(supabase, userId),
  ])

  const achievements = achievementsRes.data || []
  const earnedIds = new Set((userAchRes.data || []).map(ua => ua.achievement_id))

  // Carrega métricas extras para conferência
  const { data: workouts } = await supabase.from('workout_logs').select('status').eq('user_id', userId).eq('status', 'yes')
  const { data: cardios } = await supabase.from('cardio_logs').select('duration_minutes').eq('user_id', userId).eq('performed', true)
  const { data: waters } = await supabase.from('daily_logs').select('date').eq('user_id', userId)

  const workoutCount = (workouts || []).length
  const totalCardioMinutes = (cardios || []).reduce((acc, curr) => acc + (curr.duration_minutes || 0), 0)

  for (const ach of achievements) {
    if (earnedIds.has(ach.id)) continue

    let unlocked = false
    switch (ach.criteria_type) {
      case 'days_completed':
        unlocked = progress.totalFinalizedDays >= ach.criteria_value
        break
      case 'streak_days':
        unlocked = progress.streak >= ach.criteria_value
        break
      case 'invictus_days':
        unlocked = progress.totalInvictusDays >= ach.criteria_value
        break
      case 'workout_count':
        unlocked = workoutCount >= ach.criteria_value
        break
      case 'cardio_minutes':
        unlocked = totalCardioMinutes >= ach.criteria_value
        break
      case 'level':
        unlocked = progress.levelInfo.level >= ach.criteria_value
        break
    }

    if (unlocked) {
      await supabase.from('user_achievements').insert({
        user_id: userId,
        achievement_id: ach.id,
      })

      if (ach.xp_reward > 0) {
        await supabase.from('xp_events').upsert(
          {
            user_id: userId,
            source_type: 'achievement',
            source_id: ach.id,
            amount: ach.xp_reward,
            description: `Conquista: ${ach.name}`,
          },
          { onConflict: 'user_id,source_type,source_id' }
        )
      }
    }
  }
}

/**
 * Avalia missões semanais dinâmicas para a semana da data informada
 */
export async function evaluateWeeklyMissions(supabase: SupabaseClient, userId: string, dateStr: string) {
  const bounds = getWeekCycleBounds(dateStr, 2)
  const weekStart = bounds.startStr
  const weekEnd = bounds.endStr

  const goals = await getUserGoals(supabase, userId)
  if (!goals) return

  // Tipos de missões padrão conforme a Seção 45
  const defaultMissions = [
    { type: 'food_compliance', target: goals.food_compliance_target_percent, xp: 50 },
    { type: 'water_days', target: 5, xp: 40 },
    { type: 'cardio_target', target: goals.cardio_weekly_target_minutes, xp: 50 },
    { type: 'workout_target', target: goals.workout_weekly_target, xp: 50 },
    { type: 'sleep_days', target: 5, xp: 40 },
  ]

  // Carrega logs da semana
  const { data: weekDailyLogs } = await supabase
    .from('daily_logs')
    .select('id, date')
    .eq('user_id', userId)
    .gte('date', weekStart)
    .lte('date', weekEnd)

  const logIds = (weekDailyLogs || []).map(l => l.id)

  let workoutsDone = 0
  let cardioTotalMinutes = 0
  let waterGoalDays = 0
  let sleepIdealDays = 0

  if (logIds.length > 0) {
    const [workouts, cardios, waters, sleeps] = await Promise.all([
      supabase.from('workout_logs').select('status').in('daily_log_id', logIds).eq('status', 'yes'),
      supabase.from('cardio_logs').select('duration_minutes').in('daily_log_id', logIds).eq('performed', true),
      supabase.from('water_logs').select('daily_log_id, amount_ml').in('daily_log_id', logIds),
      supabase.from('sleep_logs').select('sleep_minutes').in('daily_log_id', logIds),
    ])

    workoutsDone = (workouts.data || []).length
    cardioTotalMinutes = (cardios.data || []).reduce((acc, curr) => acc + (curr.duration_minutes || 0), 0)

    // Agrupa água por dia
    const waterByDay: Record<string, number> = {}
    for (const w of waters.data || []) {
      waterByDay[w.daily_log_id] = (waterByDay[w.daily_log_id] || 0) + (w.amount_ml || 0)
    }
    waterGoalDays = Object.values(waterByDay).filter(val => val >= goals.water_daily_target_ml).length

    sleepIdealDays = (sleeps.data || []).filter(s => (s.sleep_minutes || 0) >= goals.sleep_ideal_minutes).length
  }

  for (const m of defaultMissions) {
    let currentVal = 0
    if (m.type === 'workout_target') currentVal = workoutsDone
    if (m.type === 'cardio_target') currentVal = cardioTotalMinutes
    if (m.type === 'water_days') currentVal = waterGoalDays
    if (m.type === 'sleep_days') currentVal = sleepIdealDays

    const completed = currentVal >= m.target

    const { data: savedMission } = await supabase
      .from('weekly_missions')
      .upsert(
        {
          user_id: userId,
          week_start_date: weekStart,
          mission_type: m.type,
          target_value: m.target,
          current_value: currentVal,
          completed,
          completed_at: completed ? new Date().toISOString() : null,
          xp_reward: m.xp,
        },
        { onConflict: 'user_id,week_start_date,mission_type' }
      )
      .select('id, completed')
      .single()

    if (completed && savedMission?.id) {
      await supabase.from('xp_events').upsert(
        {
          user_id: userId,
          source_type: 'weekly_mission',
          source_id: savedMission.id,
          amount: m.xp,
          description: `Missão Semanal: ${m.type} (${weekStart})`,
        },
        { onConflict: 'user_id,source_type,source_id' }
      )
    }
  }
}

/**
 * Consolidação semanal analítica
 */
export async function getWeeklySummaries(supabase: SupabaseClient, userId: string, weeksCount = 8) {
  // Carrega todas as semanas a partir de hoje retrocedendo
  const today = new Date()
  const summaries: any[] = []

  for (let i = 0; i < weeksCount; i++) {
    const targetDate = new Date(today)
    targetDate.setDate(targetDate.getDate() - i * 7)

    const bounds = getWeekCycleBounds(targetDate, 2)
    const weekNumber = getWeekNumber(bounds.start)

    const { data: dailyLogs } = await supabase
      .from('daily_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('date', bounds.startStr)
      .lte('date', bounds.endStr)

    const logs = dailyLogs || []
    const logIds = logs.map(l => l.id)

    let foodComplianceAvg: number | null = null
    let trainingDays = 0
    let trainingAvgDuration: number | null = null
    let cardioDays = 0
    let cardioAvgDuration: number | null = null
    let waterAvgMl: number | null = null
    let sleepAvgMinutes: number | null = null
    let invictusDaysCount = logs.filter(l => l.is_invictus_day).length

    if (logIds.length > 0) {
      const [meals, workouts, cardios, waters, sleeps] = await Promise.all([
        supabase.from('meal_logs').select('*').in('daily_log_id', logIds),
        supabase.from('workout_logs').select('*').in('daily_log_id', logIds),
        supabase.from('cardio_logs').select('*').in('daily_log_id', logIds),
        supabase.from('water_logs').select('*').in('daily_log_id', logIds),
        supabase.from('sleep_logs').select('*').in('daily_log_id', logIds),
      ])

      // Alimentação diária média
      const dailyMeals: Record<string, MealRecord[]> = {}
      for (const m of meals.data || []) {
        if (!dailyMeals[m.daily_log_id]) dailyMeals[m.daily_log_id] = []
        dailyMeals[m.daily_log_id].push({ status: m.status })
      }
      const foodDailyVals = Object.values(dailyMeals)
        .map(calculateFoodCompliance)
        .filter((val): val is number => val !== null)
      foodComplianceAvg = foodDailyVals.length > 0 ? Number((foodDailyVals.reduce((a, b) => a + b, 0) / foodDailyVals.length).toFixed(1)) : null

      // Treinos
      const workoutMetrics = calculateWorkoutMetrics(workouts.data as any || [])
      trainingDays = workoutMetrics.trainingDays
      trainingAvgDuration = workoutMetrics.averageDuration

      // Cardio
      const cardioMetrics = calculateCardioMetrics(cardios.data as any || [])
      cardioDays = cardioMetrics.activeDays
      cardioAvgDuration = cardioMetrics.averageDuration

      // Água: agrupa diário e filtra > 0
      const waterDailyTotals: Record<string, number> = {}
      for (const w of waters.data || []) {
        waterDailyTotals[w.daily_log_id] = (waterDailyTotals[w.daily_log_id] || 0) + (w.amount_ml || 0)
      }
      waterAvgMl = calculateWaterWeeklyAverage(Object.values(waterDailyTotals))

      // Sono
      const sleepMetrics = calculateSleepWeeklyMetrics(sleeps.data as any || [])
      sleepAvgMinutes = sleepMetrics.averageMinutes
    }

    summaries.push({
      weekLabel: `Semana ${weekNumber}`,
      period: bounds.label,
      weekStart: bounds.startStr,
      weekEnd: bounds.endStr,
      foodCompliance: foodComplianceAvg,
      trainingDays,
      trainingAvgDuration,
      cardioDays,
      cardioAvgDuration,
      waterAvgMl,
      sleepAvgMinutes,
      invictusDaysCount,
      hasData: logs.length > 0,
    })
  }

  // Inverte para exibir cronologicamente nos gráficos
  const chronological = [...summaries].reverse()

  // Calcula linha "MÉDIA GERAL DO PERÍODO"
  const generalPeriodAverage = {
    foodCompliance: calculatePeriodAverage(chronological.map(s => s.foodCompliance)),
    trainingDays: calculatePeriodAverage(chronological.map(s => s.trainingDays)),
    trainingAvgDuration: calculatePeriodAverage(chronological.map(s => s.trainingAvgDuration)),
    cardioDays: calculatePeriodAverage(chronological.map(s => s.cardioDays)),
    cardioAvgDuration: calculatePeriodAverage(chronological.map(s => s.cardioAvgDuration)),
    waterAvgMl: calculatePeriodAverage(chronological.map(s => s.waterAvgMl)),
    sleepAvgMinutes: calculatePeriodAverage(chronological.map(s => s.sleepAvgMinutes)),
    invictusDaysCount: calculatePeriodAverage(chronological.map(s => s.invictusDaysCount)),
  }

  return {
    weeks: chronological,
    generalPeriodAverage,
  }
}

function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
}

export interface PatientHabitSummary {
  profileId: string
  patientId?: string
  fullName: string
  email: string
  whatsapp?: string
  consultancyStatus: 'active' | 'expiring' | 'expired' | 'scheduled' | 'free'
  consultancyStatusLabel: string
  planInfo?: string
  level: number
  levelName: string
  xp: number
  streak: number
  invictusDays: number
  hasGoals: boolean
  lastActivityDate?: string
}

/**
 * Retorna o resumo de hábitos de todos os pacientes cadastrados para o painel do nutricionista.
 * Funciona de forma universal (com ou sem consultoria).
 */
export async function getAllPatientsHabitSummaries(
  supabase: SupabaseClient
): Promise<PatientHabitSummary[]> {
  const { data: profiles, error: profError } = await supabase
    .from('profiles')
    .select('id, full_name, created_at')
    .eq('role', 'patient')
    .order('full_name')

  if (profError || !profiles) return []

  const profileIds = profiles.map(p => p.id)
  if (profileIds.length === 0) return []

  const [patientsRes, accessReqsRes, goalVersionsRes, allDailyLogsRes, xpEventsRes] = await Promise.all([
    supabase
      .from('patients')
      .select('id, profile_id, full_name, email, whatsapp, plans(id, start_date, end_date, duration_months)')
      .in('profile_id', profileIds),
    supabase
      .from('access_requests')
      .select('profile_id, email, whatsapp')
      .in('profile_id', profileIds),
    supabase
      .from('goal_versions')
      .select('user_id')
      .in('user_id', profileIds),
    supabase
      .from('daily_logs')
      .select('user_id, date, is_invictus_day, daily_score')
      .in('user_id', profileIds)
      .order('date', { ascending: false }),
    supabase
      .from('xp_events')
      .select('user_id, amount')
      .in('user_id', profileIds),
  ])

  const patientMap = new Map((patientsRes.data || []).map(p => [p.profile_id, p]))
  const accessMap = new Map((accessReqsRes.data || []).map(r => [r.profile_id, r]))
  const goalsSet = new Set((goalVersionsRes.data || []).map(g => g.user_id))

  const logsByUser = new Map<string, Array<{ date: string; is_invictus_day: boolean; daily_score: number | null }>>()
  for (const log of (allDailyLogsRes.data || [])) {
    let list = logsByUser.get(log.user_id)
    if (!list) {
      list = []
      logsByUser.set(log.user_id, list)
    }
    list.push(log)
  }

  const xpByUser = new Map<string, number>()
  for (const evt of (xpEventsRes.data || [])) {
    xpByUser.set(evt.user_id, (xpByUser.get(evt.user_id) || 0) + (evt.amount || 0))
  }

  const today = new Date().toISOString().slice(0, 10)

  return profiles.map(profile => {
    const patient = patientMap.get(profile.id)
    const access = accessMap.get(profile.id)
    const userLogs = logsByUser.get(profile.id) || []
    const totalXp = xpByUser.get(profile.id) || 0

    const levelInfo = calculateLevelFromXp(totalXp)
    const invictusDays = userLogs.filter(l => l.is_invictus_day).length
    const streak = calculateStreak(userLogs.map(l => l.date))
    const lastActivityDate = userLogs[0]?.date

    let consultancyStatus: 'active' | 'expiring' | 'expired' | 'scheduled' | 'free' = 'free'
    let consultancyStatusLabel = 'Acesso Livre'
    let planInfo: string | undefined = undefined

    if (patient && Array.isArray(patient.plans) && patient.plans.length > 0) {
      const curPlan = currentPlan(patient.plans as any, today)
      if (curPlan) {
        const pStatus = recordPlanStatus(curPlan, today)
        if (pStatus === 'active') {
          consultancyStatus = 'active'
          consultancyStatusLabel = 'Consultoria Ativa'
        } else if (pStatus === 'expiring') {
          consultancyStatus = 'expiring'
          consultancyStatusLabel = 'Próximo do Vencimento'
        } else if (pStatus === 'expired') {
          consultancyStatus = 'expired'
          consultancyStatusLabel = 'Plano Expirado'
        } else if (pStatus === 'scheduled') {
          consultancyStatus = 'scheduled'
          consultancyStatusLabel = 'Agendado'
        }
        planInfo = `Vence em ${curPlan.end_date}`
      }
    }

    const fullName = patient?.full_name || profile.full_name || 'Paciente'
    const email = patient?.email || access?.email || ''
    const whatsapp = patient?.whatsapp || access?.whatsapp || undefined

    return {
      profileId: profile.id,
      patientId: patient?.id,
      fullName,
      email,
      whatsapp,
      consultancyStatus,
      consultancyStatusLabel,
      planInfo,
      level: levelInfo.level,
      levelName: levelInfo.title || `Nível ${levelInfo.level}`,
      xp: totalXp,
      streak,
      invictusDays,
      hasGoals: goalsSet.has(profile.id),
      lastActivityDate,
    }
  })
}

export interface PatientFullHabitReport {
  patientInfo: {
    profileId: string
    patientId?: string
    fullName: string
    email: string
    whatsapp?: string
    consultancyStatus: 'active' | 'expiring' | 'expired' | 'scheduled' | 'free'
    consultancyStatusLabel: string
    planInfo?: string
  }
  goals: UserGoal | null
  progress: {
    streak: number
    levelInfo: any
    totalXp: number
    totalInvictusDays: number
    totalFinalizedDays: number
    consistency14: {
      invictusCount: number
      totalDays: number
      label: string
      percent?: number
    }
  }
  mealDefinitions: MealDef[]
  workoutSchedule: any[]
  cardioSchedule: any[]
  weeklySummaries: {
    weeks: any[]
    generalPeriodAverage: any
  }
  achievements: Array<{
    id: string
    code: string
    name: string
    description: string
    icon: string
    xp_reward: number
    is_unlocked: boolean
    earned_at: string | null
  }>
  weeklyMissions: any[]
  recentLogs: Array<{
    id: string
    date: string
    finalized_at: string | null
    daily_score: number | null
    daily_xp: number
    is_invictus_day: boolean
    meals: Array<{
      id: string
      name: string
      status: string
      notes?: string | null
    }>
    workout: {
      status: string | null
      duration_minutes: number | null
      notes?: string | null
    } | null
    cardio: {
      performed: boolean
      duration_minutes: number | null
      notes?: string | null
    } | null
    water_amount: number
    sleep: {
      sleep_minutes: number | null
      notes?: string | null
    } | null
  }>
}

/**
 * Retorna o relatório completo de hábitos de um paciente específico (por patientId ou profileId).
 */
export async function getPatientFullHabitReport(
  supabase: SupabaseClient,
  identifier: string
): Promise<PatientFullHabitReport | null> {
  let profileId = identifier
  let patientId: string | undefined = undefined
  let fullName = 'Paciente'
  let email = ''
  let whatsapp: string | undefined = undefined
  let plans: any[] = []

  // Tenta por patients.id
  const { data: patientByPatId } = await supabase
    .from('patients')
    .select('id, profile_id, full_name, email, whatsapp, plans(id, start_date, end_date, duration_months)')
    .eq('id', identifier)
    .maybeSingle()

  if (patientByPatId) {
    patientId = patientByPatId.id
    profileId = patientByPatId.profile_id
    fullName = patientByPatId.full_name
    email = patientByPatId.email
    whatsapp = patientByPatId.whatsapp
    plans = (patientByPatId.plans as any[]) || []
  } else {
    // Tenta por profiles.id
    const { data: profile } = await supabase
      .from('profiles')
      .select('id, full_name')
      .eq('id', identifier)
      .maybeSingle()

    if (!profile) return null

    profileId = profile.id
    fullName = profile.full_name || 'Paciente'

    const { data: patientByProfId } = await supabase
      .from('patients')
      .select('id, full_name, email, whatsapp, plans(id, start_date, end_date, duration_months)')
      .eq('profile_id', profileId)
      .maybeSingle()

    if (patientByProfId) {
      patientId = patientByProfId.id
      fullName = patientByProfId.full_name || fullName
      email = patientByProfId.email
      whatsapp = patientByProfId.whatsapp
      plans = (patientByProfId.plans as any[]) || []
    } else {
      const { data: access } = await supabase
        .from('access_requests')
        .select('email, whatsapp')
        .eq('profile_id', profileId)
        .maybeSingle()

      if (access) {
        email = access.email || ''
        whatsapp = access.whatsapp || undefined
      }
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  let consultancyStatus: 'active' | 'expiring' | 'expired' | 'scheduled' | 'free' = 'free'
  let consultancyStatusLabel = 'Acesso Livre ao Diário'
  let planInfo: string | undefined = undefined

  if (plans.length > 0) {
    const curPlan = currentPlan(plans, today)
    if (curPlan) {
      const pStatus = recordPlanStatus(curPlan, today)
      if (pStatus === 'active') {
        consultancyStatus = 'active'
        consultancyStatusLabel = 'Consultoria Ativa'
      } else if (pStatus === 'expiring') {
        consultancyStatus = 'expiring'
        consultancyStatusLabel = 'Próximo do Vencimento'
      } else if (pStatus === 'expired') {
        consultancyStatus = 'expired'
        consultancyStatusLabel = 'Plano Expirado'
      } else if (pStatus === 'scheduled') {
        consultancyStatus = 'scheduled'
        consultancyStatusLabel = 'Agendado'
      }
      planInfo = `Vencimento: ${curPlan.end_date}`
    }
  }

  const bounds = getWeekCycleBounds(today, 2)
  const [
    goals,
    progress,
    weeklySummaries,
    mealDefsRes,
    workoutSchedRes,
    cardioSchedRes,
    achCatalogRes,
    userAchRes,
    missionsRes,
    dailyLogsRes
  ] = await Promise.all([
    getUserGoals(supabase, profileId),
    getUserProgress(supabase, profileId),
    getWeeklySummaries(supabase, profileId, 12),
    supabase.from('meal_definitions').select('*').eq('user_id', profileId).order('display_order'),
    supabase.from('workout_schedule').select('*').eq('user_id', profileId),
    supabase.from('cardio_schedule').select('*').eq('user_id', profileId),
    supabase.from('achievements').select('*').order('xp_reward', { ascending: true }),
    supabase.from('user_achievements').select('achievement_id, earned_at').eq('user_id', profileId),
    supabase.from('weekly_missions').select('*').eq('user_id', profileId).eq('week_start_date', bounds.startStr),
    supabase
      .from('daily_logs')
      .select(`
        id,
        date,
        finalized_at,
        daily_score,
        daily_xp,
        is_invictus_day,
        meal_logs(id, meal_definition_id, status, notes, meal_definitions(name)),
        workout_logs(id, status, duration_minutes, notes),
        cardio_logs(id, performed, duration_minutes, notes),
        water_logs(id, amount_ml),
        sleep_logs(id, sleep_minutes, notes)
      `)
      .eq('user_id', profileId)
      .order('date', { ascending: false })
      .limit(90)
  ])

  const earnedMap = new Map((userAchRes.data || []).map((ua: any) => [ua.achievement_id, ua.earned_at]))
  const achievements = (achCatalogRes.data || []).map((ach: any) => ({
    id: ach.id,
    code: ach.code,
    name: ach.name,
    description: ach.description,
    icon: ach.icon,
    xp_reward: ach.xp_reward,
    is_unlocked: earnedMap.has(ach.id),
    earned_at: earnedMap.get(ach.id) || null,
  }))

  const recentLogs = (dailyLogsRes.data || []).map((l: any) => {
    const workout = Array.isArray(l.workout_logs) ? l.workout_logs[0] : l.workout_logs
    const cardio = Array.isArray(l.cardio_logs) ? l.cardio_logs[0] : l.cardio_logs
    const sleep = Array.isArray(l.sleep_logs) ? l.sleep_logs[0] : l.sleep_logs
    const waters = Array.isArray(l.water_logs) ? l.water_logs : []
    const waterSum = waters.reduce((acc: number, curr: any) => acc + (curr?.amount_ml || 0), 0)
    const mealLogs = Array.isArray(l.meal_logs) ? l.meal_logs : []

    const meals = mealLogs.map((m: any) => {
      const def = Array.isArray(m.meal_definitions) ? m.meal_definitions[0] : m.meal_definitions
      return {
        id: m.id,
        name: def?.name || 'Refeição',
        status: m.status,
        notes: m.notes,
      }
    })

    return {
      id: l.id,
      date: l.date,
      finalized_at: l.finalized_at,
      daily_score: l.daily_score,
      daily_xp: l.daily_xp,
      is_invictus_day: l.is_invictus_day,
      meals,
      workout: workout ? {
        status: workout.status,
        duration_minutes: workout.duration_minutes,
        notes: workout.notes,
      } : null,
      cardio: cardio ? {
        performed: !!cardio.performed,
        duration_minutes: cardio.duration_minutes,
        notes: cardio.notes,
      } : null,
      water_amount: waterSum,
      sleep: sleep ? {
        sleep_minutes: sleep.sleep_minutes,
        notes: sleep.notes,
      } : null,
    }
  })

  return {
    patientInfo: {
      profileId,
      patientId,
      fullName,
      email,
      whatsapp,
      consultancyStatus,
      consultancyStatusLabel,
      planInfo,
    },
    goals,
    progress,
    mealDefinitions: mealDefsRes.data || [],
    workoutSchedule: workoutSchedRes.data || [],
    cardioSchedule: cardioSchedRes.data || [],
    weeklySummaries,
    achievements,
    weeklyMissions: missionsRes.data || [],
    recentLogs,
  }
}
