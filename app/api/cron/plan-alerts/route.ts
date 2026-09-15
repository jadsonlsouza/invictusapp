import { timingSafeEqual } from 'node:crypto'
import { createPlanAlerts } from '@/lib/domain/alerts'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  const received = Buffer.from(request.headers.get('authorization') ?? '')
  const expected = Buffer.from(`Bearer ${secret ?? ''}`)
  if (!secret || received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return Response.json({ error: 'Não autorizado.' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
  }
  try { return Response.json({ created: await createPlanAlerts() }, { headers: { 'Cache-Control': 'no-store' } }) }
  catch { return Response.json({ error: 'Não foi possível gerar os alertas.' }, { status: 500 }) }
}
