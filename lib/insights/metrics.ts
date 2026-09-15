import { calendarDate, fortalezaDate } from '@/lib/domain/plans'

export type MetricFeedback = { submitted_at: string; data: Record<string, unknown> }
export type MetricSeries = { key: string; label: string; unit: string; points: { date: string; value: number }[] }
const metrics = [
  ['fastingWeight', 'Peso em jejum', 'kg'], ['adherence', 'Adesão', '%'],
  ['sleepHours', 'Horas de sono', 'h'], ['sleepQuality', 'Qualidade do sono', '/10'],
  ['appetite', 'Apetite', '/10'], ['waterLiters', 'Água', 'L/dia'],
  ['trainingPerformance', 'Desempenho no treino', '/10'], ['cardioDays', 'Cardio por semana', 'dias'],
  ['cardioMinutes', 'Duração do cardio', 'min/sessão'],
] as const

export function buildMetricSeries(feedbacks: MetricFeedback[]): MetricSeries[] {
  const ordered = [...feedbacks].sort((a, b) => a.submitted_at.localeCompare(b.submitted_at))
  return metrics.map(([key, label, unit]) => ({ key, label, unit, points: ordered.flatMap(feedback => {
    const value = feedback.data[key]
    return typeof value === 'number' && Number.isFinite(value)
      ? [{ date: fortalezaDate(new Date(feedback.submitted_at)), value }] : []
  }) })).filter(series => series.points.length > 0)
}

export function weightDelta(initialWeight: unknown, feedbacks: MetricFeedback[]): number | null {
  if (typeof initialWeight !== 'number' || !Number.isFinite(initialWeight)) return null
  const last = buildMetricSeries(feedbacks).find(series => series.key === 'fastingWeight')?.points.at(-1)
  return last ? Math.round((last.value - initialWeight) * 100) / 100 : null
}

export function displayDate(date: string) { return date.split('-').reverse().join('/') }

/** Calendar weeks intersecting the selected interval, including partial first/last weeks. */
export function periodInsights(feedbacks: MetricFeedback[], start: string, end: string) {
  const monday = (date: string) => {
    const value = calendarDate(date)
    value.setUTCDate(value.getUTCDate() - (value.getUTCDay() + 6) % 7)
    return value.getTime()
  }
  const filtered = feedbacks.filter(feedback => {
    const date = fortalezaDate(new Date(feedback.submitted_at))
    return date >= start && date <= end
  }).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at))
  const series = buildMetricSeries(filtered)
  const summaries = series.map(metric => ({ ...metric,
    count: metric.points.length,
    average: metric.points.reduce((sum, point) => sum + point.value, 0) / metric.points.length,
    change: metric.points.length < 2 ? null : metric.points.at(-1)!.value - metric.points[0].value,
  }))
  const totalWeeks = Math.max(0, 1 + Math.round((monday(end) - monday(start)) / (7 * 86_400_000)))
  const weeks = new Set(filtered.map(feedback => monday(fortalezaDate(new Date(feedback.submitted_at)))))
  const weeksWithFeedback = weeks.size
  const weekDuration = 7 * 86_400_000
  const missingWeeks: string[] = []
  let longestStreak = 0, streak = 0
  for (let week = monday(start); week <= monday(end); week += weekDuration) {
    if (weeks.has(week)) { streak++; longestStreak = Math.max(longestStreak, streak) }
    else { streak = 0; missingWeeks.push(new Date(week).toISOString().slice(0, 10)) }
  }
  const late = filtered.filter(item => calendarDate(fortalezaDate(new Date(item.submitted_at))).getUTCDay() > 2 || calendarDate(fortalezaDate(new Date(item.submitted_at))).getUTCDay() === 0).length
  const timelines = [['bowelFrequency', 'Função intestinal'], ['mostHungryMeal', 'Refeição de maior fome'], ['leastHungryMeal', 'Refeição de menor fome'], ['adherenceReason', 'Motivos da adesão']].map(([key, label]) => ({ key, label, points: filtered.flatMap(item => {
    const value = item.data[key]
    if (key === 'adherenceReason' && (typeof item.data.adherence !== 'number' || item.data.adherence >= 100)) return []
    return typeof value === 'string' && value.trim() ? [{ date: fortalezaDate(new Date(item.submitted_at)), value: value.trim() }] : []
  }) })).filter(item => item.points.length > 0)
  const eventSummary = (flag: string, detail: string) => ({
    known: filtered.filter(item => typeof item.data[flag] === 'boolean').length,
    count: filtered.filter(item => item.data[flag] === true).length,
    points: filtered.flatMap(item => item.data[flag] === true ? [{ date: fortalezaDate(new Date(item.submitted_at)), detail: typeof item.data[detail] === 'string' ? item.data[detail] as string : '' }] : []),
  })
  const weeklyWeights = new Map<number, { date: string; value: number }>()
  for (const point of series.find(item => item.key === 'fastingWeight')?.points ?? []) weeklyWeights.set(monday(point.date), point)
  const weeklyWeight = [...weeklyWeights.entries()].flatMap(([week, point]) => {
    const previous = weeklyWeights.get(week - weekDuration)
    return previous ? [{ date: point.date, change: point.value - previous.value, percent: previous.value !== 0 ? 100 * (point.value - previous.value) / previous.value : null }] : []
  })
  return { series, summaries, feedbackCount: filtered.length, regularity: { weeksWithFeedback, totalWeeks, percent: totalWeeks ? Math.round(100 * weeksWithFeedback / totalWeeks) : 0 },
    cadence: { onTime: filtered.length - late, late, longestStreak, missingWeeks }, timelines, weeklyWeight,
    events: { newMedication: eventSummary('newMedication', 'medicationDetails'), needsAdjustment: eventSummary('needsAdjustment', 'adjustmentDetails') },
  }
}
