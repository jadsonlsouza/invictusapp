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
  const weight = insights.summaries.find(metric => metric.key === 'fastingWeight')
  const adherence = insights.summaries.find(metric => metric.key === 'adherence')
  const water = insights.summaries.find(metric => metric.key === 'waterLiters')
  const latest = [...feedbacks].filter(item => { const date = fortalezaDate(new Date(item.submitted_at)); return date >= start && date <= today }).sort((a, b) => a.submitted_at.localeCompare(b.submitted_at)).at(-1)
  const attention = latest ? ([['needsAdjustment', 'adjustmentDetails', 'Pedido de ajuste'], ['newMedication', 'medicationDetails', 'Nova medicação']] as const).flatMap(([flag, detail, label]) => latest.data[flag] === true ? [{ label, detail: typeof latest.data[detail] === 'string' ? latest.data[detail] as string : 'Relatado pelo paciente.' }] : []) : []
  return <section aria-label="Evolução" className="record-evolution">
    <div className="section-heading"><div><p className="clinical-kicker">ACOMPANHAMENTO</p><h2>Evolução</h2><p className="clinical-hint">Indicadores e relatos para orientar sua próxima conversa.</p></div>
      <label>Período da evolução<select value={period} onChange={event => setPeriod(event.target.value)}><option value="all">Todo o histórico</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option></select></label></div>
    <p className="period-caption">{displayDate(start)} a {displayDate(today)} · {insights.feedbackCount} feedback(s)</p>
    {attention.length > 0 && <aside className="attention-grid" aria-label="Atenção no último feedback">{attention.map(item => <div className="attention-card" key={item.label}><p className="clinical-kicker">ÚLTIMO FEEDBACK · {displayDate(fortalezaDate(new Date(latest!.submitted_at)))}</p><h3>{item.label}</h3><p>{item.detail}</p></div>)}</aside>}
    <section aria-label="Resumo do período"><dl className="summary-grid">
      <div className="summary-card"><dt>Último peso registrado</dt><dd>{weight ? `${format(weight.points.at(-1)!.value)} kg` : 'Sem registro'}</dd><small>{weight ? displayDate(weight.points.at(-1)!.date) : 'Aguardando feedback'}</small></div>
      <div className="summary-card"><dt>Adesão média</dt><dd>{adherence ? `${format(adherence.average)}%` : 'Sem registro'}</dd><small>{adherence ? `${adherence.count} observação(ões) no período` : 'Aguardando feedback'}</small></div>
      <div className="summary-card"><dt>Última hidratação registrada</dt><dd>{water ? `${format(water.points.at(-1)!.value)} L/dia` : 'Sem registro'}</dd><small>{water ? displayDate(water.points.at(-1)!.date) : 'Aguardando feedback'}</small></div>
      <div className="summary-card"><dt>Feedbacks no período</dt><dd>{insights.feedbackCount}</dd><small>{insights.regularity.weeksWithFeedback} de {insights.regularity.totalWeeks} semanas com registro</small></div>
    </dl></section>
    <div className="record-baseline">
    <p>Variação desde a anamnese: {delta === null ? 'dados insuficientes' : `${delta > 0 ? '+' : ''}${format(delta)} kg`}</p>
    {baselinePercent !== null && <p>Percentual desde a anamnese: {baselinePercent > 0 ? '+' : ''}{format(baselinePercent)}%.</p>}
    </div><div className="record-panel">
    <h3>Consistência do acompanhamento</h3>
    <p>Regularidade: {insights.regularity.weeksWithFeedback} de {insights.regularity.totalWeeks} semanas com feedback ({insights.regularity.percent}%).</p>
    <p>Pontualidade dos registros: {insights.cadence.onTime} até terça-feira · {insights.cadence.late} após terça-feira. Maior sequência: {insights.cadence.longestStreak} semana(s).</p>
    <p className="clinical-hint">Pontualidade usa a data do registro atual; uma substituição pode alterar essa data.</p>
    {insights.cadence.missingWeeks.length > 0 && <details><summary>Semanas sem registro ({insights.cadence.missingWeeks.length})</summary><ul>{insights.cadence.missingWeeks.map(week => <li key={week}>Semana de {displayDate(week)}{week <= today && calendarDate(today).getTime() < calendarDate(week).getTime() + 2 * 86_400_000 ? ' — prazo de terça ainda em aberto' : ''}</li>)}</ul></details>}
    <p className="clinical-hint">Semanas de segunda a domingo que intersectam o período, incluindo semanas parciais. Em todo o histórico, a contagem começa no primeiro feedback. Médias usam somente valores registrados; variação compara a primeira e a última observação do período.</p>
    </div>
    <h3 className="analysis-heading">Medidas e hábitos</h3>
    {insights.summaries.length ? <div className="metrics-grid">{insights.summaries.map(metric => <div className="metric-detail" key={metric.key}><MetricChart series={metric} /><p>Média de {metric.label.toLowerCase()}: {format(metric.average)} {metric.unit} ({metric.count} observações).</p><p>Variação no período: {metric.change === null ? 'dados insuficientes' : `${metric.change > 0 ? '+' : ''}${format(metric.change)} ${metric.unit === '%' ? 'pontos percentuais' : metric.unit}`}</p></div>)}</div> : <p className="record-panel">Nenhum dado de feedback disponível neste período.</p>}
    <div className="record-panel">
    <h3>Variação semanal do peso</h3><p className="clinical-hint">Último peso registrado de cada semana comparado à semana anterior. Semanas sem peso não são interpoladas.</p>
    {insights.weeklyWeight.length ? <ul>{insights.weeklyWeight.map(point => <li key={point.date}>{displayDate(point.date)}: {point.change > 0 ? '+' : ''}{format(point.change)} kg{point.percent !== null && ` (${point.percent > 0 ? '+' : ''}${format(point.percent)}%)`}</li>)}</ul> : <p>Dados insuficientes em semanas consecutivas.</p>}
    </div><h3 className="analysis-heading">Relatos e sinais da rotina</h3><div className="record-notes-grid">
    {insights.timelines.map(timeline => <section className="record-panel" key={timeline.key} aria-label={timeline.label}><h3>{timeline.label}</h3><p>Atual no período: {timeline.points.at(-1)!.value}</p><ul>{timeline.points.map((point, index) => <li key={`${point.date}-${index}`}>{displayDate(point.date)}: {point.value}</li>)}</ul></section>)}
    {([{ key: 'needsAdjustment', label: 'Pedidos de ajuste alimentar' }, { key: 'newMedication', label: 'Novas medicações' }] as const).map(({ key, label }) => { const event = insights.events[key]; return <section className="record-panel" key={key} aria-label={label}><h3>{label}</h3>{event.known ? <><p>{event.count} indicação(ões) em {event.known} resposta(s) informada(s).</p><ul>{event.points.map((point, index) => <li key={`${point.date}-${index}`}>{displayDate(point.date)}{point.detail && `: ${point.detail}`}</li>)}</ul></> : <p>Sem respostas informadas neste período.</p>}</section> })}
    </div>
  </section>
}
