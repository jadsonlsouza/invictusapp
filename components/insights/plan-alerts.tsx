import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { fortalezaDate } from '@/lib/domain/plans'

export async function PlanAlerts({ recipientId, nutritionist = false }: { recipientId: string; nutritionist?: boolean }) {
  const supabase = await createClient()
  const { data, error } = await supabase.from('notifications').select('id, patient_id, message, window_date').eq('recipient_id', recipientId).eq('kind', 'plan_expiring_7_days').gte('window_date', fortalezaDate()).order('window_date')
  if (error) return <p role="status">Não foi possível carregar os avisos de plano. Atualize a página.</p>
  return <section aria-label="Avisos de plano" className="plan-alerts"><h2>Avisos de plano</h2>{data.length ? <ul>{data.map(alert => <li key={alert.id}><p>{alert.message}</p>{nutritionist ? <Link href={`/nutricionista/pacientes/${alert.patient_id}/plano`}>Ver plano</Link> : <p>Fale com seu nutricionista para combinar a renovação.</p>}</li>)}</ul> : <p>Nenhum aviso de vencimento no momento.</p>}</section>
}
