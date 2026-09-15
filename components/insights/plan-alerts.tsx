import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { fortalezaDate } from '@/lib/domain/plans'
import { planAlertMessage } from '@/lib/domain/alerts'

export async function PlanAlerts({ recipientId, nutritionist = false }: { recipientId: string; nutritionist?: boolean }) {
  const supabase = await createClient()
  const today = fortalezaDate()
  const { data, error } = await supabase.from('notifications').select('id, patient_id, window_date, patients(full_name)').eq('recipient_id', recipientId).eq('kind', 'plan_expiring_7_days').gte('window_date', today).order('window_date')
  if (error) return <p role="status">Não foi possível carregar os avisos de plano. Atualize a página.</p>
  return <section aria-label="Avisos de plano" className="plan-alerts"><h2>Avisos de plano</h2>{data.length ? <ul>{data.map(alert => { const patient = Array.isArray(alert.patients) ? alert.patients[0] : alert.patients; return <li key={alert.id}><p>{planAlertMessage(patient?.full_name ?? 'paciente', alert.window_date, today)}</p>{nutritionist ? <Link href={`/nutricionista/pacientes/${alert.patient_id}/plano`}>Ver plano</Link> : <p>Fale com seu nutricionista para combinar a renovação.</p>}</li> })}</ul> : <p>Nenhum aviso de vencimento no momento.</p>}</section>
}
