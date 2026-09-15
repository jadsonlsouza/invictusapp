import { displayDate, type MetricSeries } from '@/lib/insights/metrics'

export function MetricChart({ series }: { series: MetricSeries }) {
  const values = series.points.map(point => point.value)
  const min = Math.min(...values), max = Math.max(...values)
  const position = (index: number) => ({ x: 15 + index * 270 / Math.max(1, values.length - 1), y: 85 - (values[index] - min) * 65 / (max - min || 1) })
  return <section className="metric-card" aria-label={series.label}><h3>{series.label}</h3>
    <p className="metric-value">{values.at(-1)?.toLocaleString('pt-BR')} <small>{series.unit}</small></p>
    <svg viewBox="0 0 300 105" role="img" aria-label={`Evolução de ${series.label}; valores nas observações abaixo`}>
      <polyline fill="none" stroke="#B9DCFF" strokeWidth="2" points={values.map((_, i) => `${position(i).x},${position(i).y}`).join(' ')} />
      {series.points.map((point, i) => <circle key={`${point.date}-${i}`} cx={position(i).x} cy={position(i).y} r="4" fill="#2F8CFF"><title>{`${displayDate(point.date)}: ${point.value.toLocaleString('pt-BR')} ${series.unit}`}</title></circle>)}
    </svg><details><summary>Ver observações ({values.length})</summary><ul>{series.points.map((point, i) => <li key={i}>{displayDate(point.date)}: {point.value.toLocaleString('pt-BR')} {series.unit}</li>)}</ul></details>
  </section>
}
