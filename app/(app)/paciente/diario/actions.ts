'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import {
  saveDailyPillars,
  quickAddWater,
  undoLastWater,
  finalizeDay,
  reopenDay,
} from '@/lib/diario/service'
import { fortalezaDate } from '@/lib/domain/plans'

async function getAuthenticatedUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Não autenticado.')
  return { supabase, user }
}

function revalidateDiary() {
  // Every diary change affects the dashboards preloaded by the navigation.
  revalidatePath('/paciente')
  revalidatePath('/paciente/historico')
  revalidatePath('/paciente/analise')
  revalidatePath('/paciente/jornada')
}

export async function saveDailyPillarsAction(dateStr: string, payload: {
  meals?: { meal_definition_id: string; status: string; notes?: string }[]
  workout?: { status: string; duration_minutes?: number | null; intensity?: string; muscle_groups?: string[]; notes?: string }
  cardio?: { performed: boolean; duration_minutes?: number | null; activity_type?: string; intensity?: string; notes?: string }
  sleep?: { sleep_minutes?: number | null; sleep_score?: number | null; notes?: string }
}) {
  const { supabase, user } = await getAuthenticatedUser()
  await saveDailyPillars(supabase, user.id, dateStr, payload)
  revalidateDiary()
  return { success: true }
}

export async function quickAddWaterAction(dateStr: string, amountMl: number) {
  const { supabase, user } = await getAuthenticatedUser()
  await quickAddWater(supabase, user.id, dateStr, amountMl)
  revalidateDiary()
  return { success: true }
}

export async function undoLastWaterAction(dateStr: string) {
  const { supabase, user } = await getAuthenticatedUser()
  await undoLastWater(supabase, user.id, dateStr)
  revalidateDiary()
  return { success: true }
}

export async function finalizeDayAction(dateStr: string) {
  const { supabase, user } = await getAuthenticatedUser()
  const result = await finalizeDay(supabase, user.id, dateStr)
  revalidateDiary()
  return { success: true, ...result }
}

export async function reopenDayAction(dateStr: string) {
  const { supabase, user } = await getAuthenticatedUser()
  await reopenDay(supabase, user.id, dateStr)
  revalidateDiary()
  return { success: true }
}

export async function saveGoalsAction(payload: {
  food_compliance_target_percent: number
  workout_weekly_target: number
  workout_target_duration_minutes: number
  cardio_weekly_target_minutes: number
  cardio_weekly_target_sessions: number
  water_daily_target_ml: number
  sleep_min_minutes: number
  sleep_ideal_minutes: number
  timezone?: string
  week_start_day?: number
  meals: { id?: string; name: string; display_order: number; is_active: boolean }[]
  workout_schedule: { weekday: number; type: 'training' | 'rest'; planned_duration_minutes: number }[]
  cardio_schedule: { weekday: number; planned: boolean; planned_duration_minutes: number }[]
}) {
  const { supabase, user } = await getAuthenticatedUser()

  // 1. Atualiza timezone e ciclo semanal no profile se fornecido
  if (payload.timezone || payload.week_start_day !== undefined) {
    await supabase
      .from('profiles')
      .update({
        timezone: payload.timezone || 'America/Sao_Paulo',
        week_start_day: payload.week_start_day ?? 2,
      })
      .eq('id', user.id)
  }

  // 2. Fecha versão anterior de metas
  const todayStr = fortalezaDate()
  await supabase
    .from('goal_versions')
    .update({ valid_until: todayStr })
    .eq('user_id', user.id)
    .is('valid_until', null)

  // 3. Insere nova versão de metas
  await supabase.from('goal_versions').insert({
    user_id: user.id,
    valid_from: todayStr,
    food_compliance_target_percent: payload.food_compliance_target_percent,
    workout_weekly_target: payload.workout_weekly_target,
    workout_target_duration_minutes: payload.workout_target_duration_minutes,
    cardio_weekly_target_minutes: payload.cardio_weekly_target_minutes,
    cardio_weekly_target_sessions: payload.cardio_weekly_target_sessions,
    water_daily_target_ml: payload.water_daily_target_ml,
    sleep_min_minutes: payload.sleep_min_minutes,
    sleep_ideal_minutes: payload.sleep_ideal_minutes,
  })

  // 4. Atualiza / insere refeições
  if (payload.meals && payload.meals.length > 0) {
    for (const meal of payload.meals) {
      if (meal.id) {
        await supabase
          .from('meal_definitions')
          .update({
            name: meal.name,
            display_order: meal.display_order,
            is_active: meal.is_active,
          })
          .eq('id', meal.id)
          .eq('user_id', user.id)
      } else {
        await supabase.from('meal_definitions').insert({
          user_id: user.id,
          name: meal.name,
          display_order: meal.display_order,
          is_active: meal.is_active,
        })
      }
    }
  }

  // 5. Cronograma de Treino
  if (payload.workout_schedule && payload.workout_schedule.length > 0) {
    for (const ws of payload.workout_schedule) {
      await supabase.from('workout_schedule').upsert(
        {
          user_id: user.id,
          weekday: ws.weekday,
          type: ws.type,
          planned_duration_minutes: ws.planned_duration_minutes,
        },
        { onConflict: 'user_id,weekday' }
      )
    }
  }

  // 6. Cronograma de Cardio
  if (payload.cardio_schedule && payload.cardio_schedule.length > 0) {
    for (const cs of payload.cardio_schedule) {
      await supabase.from('cardio_schedule').upsert(
        {
          user_id: user.id,
          weekday: cs.weekday,
          planned: cs.planned,
          planned_duration_minutes: cs.planned_duration_minutes,
        },
        { onConflict: 'user_id,weekday' }
      )
    }
  }

  revalidateDiary()
  revalidatePath('/paciente/metas')
  return { success: true }
}
