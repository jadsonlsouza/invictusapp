import { requireClinicalUser } from '@/lib/auth/clinical'
import { createClient } from '@/lib/supabase/server'
import { getUserProgress, getUserGoals } from '@/lib/diario/service'
import { getWeekCycleBounds } from '@/lib/diario/calculations'
import { JornadaDashboard } from '@/components/diario/jornada-dashboard'

export const dynamic = 'force-dynamic'

export default async function PacienteJornadaPage() {
  const { user } = await requireClinicalUser('patient')
  const supabase = await createClient()

  const todayStr = new Date().toISOString().slice(0, 10)
  const bounds = getWeekCycleBounds(todayStr, 2)

  const [progress, goals, achCatalogRes, userAchRes, weeklyMissionsRes] = await Promise.all([
    getUserProgress(supabase, user.id),
    getUserGoals(supabase, user.id),
    supabase.from('achievements').select('*').order('xp_reward', { ascending: true }),
    supabase.from('user_achievements').select('achievement_id, earned_at').eq('user_id', user.id),
    supabase.from('weekly_missions').select('*').eq('user_id', user.id).eq('week_start_date', bounds.startStr),
  ])

  const earnedMap = new Map((userAchRes.data || []).map((ua) => [ua.achievement_id, ua.earned_at]))

  const achievements = (achCatalogRes.data || []).map((ach) => ({
    id: ach.id,
    code: ach.code,
    name: ach.name,
    description: ach.description,
    icon: ach.icon,
    xp_reward: ach.xp_reward,
    is_unlocked: earnedMap.has(ach.id),
    earned_at: earnedMap.get(ach.id) || null,
  }))

  const savedMissions = weeklyMissionsRes.data || []

  // Prepara missões da semana
  const missionConfig = [
    {
      type: 'food_compliance',
      title: 'Nutrição de Ferro',
      description: `Atingir ${goals?.food_compliance_target_percent || 80}% de cumprimento alimentar na semana`,
      target: goals?.food_compliance_target_percent || 80,
      xp: 50,
      unit: '%',
    },
    {
      type: 'water_days',
      title: 'Hidratação Implacável',
      description: `Bater a meta diária de água em pelo menos 5 dias da semana`,
      target: 5,
      xp: 40,
      unit: 'dias',
    },
    {
      type: 'cardio_target',
      title: 'Motor Ligado',
      description: `Cumprir a meta semanal de ${goals?.cardio_weekly_target_minutes || 180} min de cardio`,
      target: goals?.cardio_weekly_target_minutes || 180,
      xp: 50,
      unit: 'min',
    },
    {
      type: 'workout_target',
      title: 'Missão Cumprida',
      description: `Completar todos os ${goals?.workout_weekly_target || 5} treinos planejados da semana`,
      target: goals?.workout_weekly_target || 5,
      xp: 50,
      unit: 'treinos',
    },
    {
      type: 'sleep_days',
      title: 'Sono de Elite',
      description: `Atingir o sono ideal (≥${Math.floor((goals?.sleep_ideal_minutes || 480) / 60)}h) em pelo menos 5 dias`,
      target: 5,
      xp: 40,
      unit: 'dias',
    },
  ]

  const mappedMissions = missionConfig.map((cfg) => {
    const found = savedMissions.find((m) => m.mission_type === cfg.type)
    return {
      type: cfg.type,
      title: cfg.title,
      description: cfg.description,
      target: cfg.target,
      current: found?.current_value || 0,
      completed: !!found?.completed,
      xp: cfg.xp,
      unit: cfg.unit,
    }
  })

  return (
    <JornadaDashboard
      progress={progress}
      achievements={achievements}
      missions={mappedMissions}
    />
  )
}
