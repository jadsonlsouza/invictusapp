'use client'
import { useState } from 'react'
import { calendarDate, fortalezaDate } from '@/lib/domain/plans'
import { displayDate, periodInsights, weightDelta, type MetricFeedback } from '@/lib/insights/metrics'
import { MetricChart } from '@/components/insights/metric-chart'

export function MetricInsights({ feedbacks, today, initialWeight }: { feedbacks: MetricFeedback[]; today: string; initialWeight: unknown }) {
  const [period, setPeriod] = useState('all')
  const firstDate = feedbacks.map(item => fortalezaDate(new Date(item.submitted_at))).filter(date => date <= today).sort()[0] ?? today
  const beginning = calendarDate(today)
  beginning.setUTCDate(beginning.getUTCDate() - (Number(period) || 1) + 1)
  const start = period === 'all' ? firstDate : beginning.toISOString().slice(0, 10)
  const insights = periodInsights(feedbacks, start, today)
  const delta = weightDelta(initialWeight, feedbacks.filter(item => fortalezaDate(new Date(item.submitted_at)) <= today))
  const baselinePercent = delta !== null && typeof initialWeight === 'number' && initialWeight > 0 ? delta / initialWeight * 100 : null
  const format = (number: number) => number.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  return <section aria-label="Evolução"><h2>Evolução</h2>
    <p>Variação desde a anamnese: {delta === null ? 'dados insuficientes' : `${delta > 0 ? '+' : ''}${format(delta)} kg`}</p>
    {baselinePercent !== null && <p>Percentual desde a anamnese: {baselinePercent > 0 ? '+' : ''}{format(baselinePercent)}%.</p>}
    <label>Período da evolução<select value={period} onChange={event => setPeriod(event.target.value)}><option value="all">Todo o histórico</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option></select></label>
    <p>{displayDate(start)} a {displayDate(today)} · {insights.feedbackCount} feedback(s)</p>
    <p>Regularidade: {insights.regularity.weeksWithFeedback} de {insights.regularity.totalWeeks} semanas com feedback ({insights.regularity.percent}%).</p>
    <p>Pontualidade dos registros: {insights.cadence.onTime} até terça-feira · {insights.cadence.late} após terça-feira. Maior sequência: {insights.cadence.longestStreak} semana(s).</p>
    <p className="clinical-hint">Pontualidade usa a data do registro atual; uma substituição pode alterar essa data.</p>
    {insights.cadence.missingWeeks.length > 0 && <details><summary>Semanas sem registro ({insights.cadence.missingWeeks.length})</summary><ul>{insights.cadence.missingWeeks.map(week => <li key={week}>Semana de {displayDate(week)}{week <= today && calendarDate(today).getTime() < calendarDate(week).getTime() + 2 * 86_400_000 ? ' — prazo de terça ainda em aberto' : ''}</li>)}</ul></details>}
    <p className="clinical-hint">Semanas de segunda a domingo que intersectam o período, incluindo semanas parciais. Em todo o histórico, a contagem começa no primeiro feedback. Médias usam somente valores registrados; variação compara a primeira e a última observação do período.</p>
    {insights.summaries.length ? <div className="metrics-grid">{insights.summaries.map(metric => <div key={metric.key}><MetricChart series={metric} /><p>Média de {metric.label.toLowerCase()}: {format(metric.average)} {metric.unit} ({metric.count} observações).</p><p>Variação no período: {metric.change === null ? 'dados insuficientes' : `${metric.change > 0 ? '+' : ''}${format(metric.change)} ${metric.unit === '%' ? 'pontos percentuais' : metric.unit}`}</p></div>)}</div> : <p>Nenhum dado de feedback disponível neste período.</p>}
    <h3>Variação semanal do peso</h3><p className="clinical-hint">Último peso registrado de cada semana comparado à semana anterior. Semanas sem peso não são interpoladas.</p>
    {insights.weeklyWeight.length ? <ul>{insights.weeklyWeight.map(point => <li key={point.date}>{displayDate(point.date)}: {point.change > 0 ? '+' : ''}{format(point.change)} kg{point.percent !== null && ` (${point.percent > 0 ? '+' : ''}${format(point.percent)}%)`}</li>)}</ul> : <p>Dados insuficientes em semanas consecutivas.</p>}
    {insights.timelines.map(timeline => <section key={timeline.key} aria-label={timeline.label}><h3>{timeline.label}</h3><p>Atual no período: {timeline.points.at(-1)!.value}</p><ul>{timeline.points.map((point, index) => <li key={`${point.date}-${index}`}>{displayDate(point.date)}: {point.value}</li>)}</ul></section>)}
    {([{ key: 'needsAdjustment', label: 'Pedidos de ajuste alimentar' }, { key: 'newMedication', label: 'Novas medicações' }] as const).map(({ key, label }) => { const event = insights.events[key]; return <section key={key} aria-label={label}><h3>{label}</h3>{event.known ? <><p>{event.count} indicação(ões) em {event.known} resposta(s) informada(s).</p><ul>{event.points.map((point, index) => <li key={`${point.date}-${index}`}>{displayDate(point.date)}{point.detail && `: ${point.detail}`}</li>)}</ul></> : <p>Sem respostas informadas neste período.</p>}</section> })}
  </section>
}
