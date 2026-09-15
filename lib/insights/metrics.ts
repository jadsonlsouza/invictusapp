import { fortalezaDate } from '@/lib/domain/plans'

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
