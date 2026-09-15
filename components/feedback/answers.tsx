import type { FeedbackData } from '@/lib/feedback/schema'

export function FeedbackAnswers({ data }: { data: FeedbackData }) {
  const rows = [
    ['Peso em jejum', `${data.fastingWeight} kg`], ['Adesão', `${data.adherence}%`],
    ...(data.adherence < 100 ? [['Motivo da adesão', data.adherenceReason]] : []),
    ['Sono', `${data.sleepHours} h · qualidade ${data.sleepQuality}/10`], ['Apetite', `${data.appetite}/10`],
    ['Mais fome', data.mostHungryMeal], ['Menos fome', data.leastHungryMeal],
    ['Água', `${data.waterLiters} L/dia`], ['Intestino', data.bowelFrequency],
    ['Treino', `${data.trainingPerformance}/10`], ['Cardio', `${data.cardioDays} dias · ${data.cardioMinutes ?? 0} min/sessão`],
    ['Medicação nova', data.newMedication ? data.medicationDetails : 'Não'],
    ['Pedido de ajuste', data.needsAdjustment ? data.adjustmentDetails : 'Não'], ['Relato', data.notes || 'Não informado'],
  ]
  return <dl className="feedback-answers">{rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}
