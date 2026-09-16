import Link from 'next/link'
import { ArrowLeft, UserRoundCheck } from 'lucide-react'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { AccessRequestQueue, type AccessRequest } from '@/components/nutritionist/access-request-queue'

export const dynamic = 'force-dynamic'

export default async function AccessRequestsPage() {
  const { supabase } = await requireClinicalUser('nutritionist')
  const { data, error } = await supabase
    .from('access_requests')
    .select('id, full_name, email, whatsapp, goal, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
  if (error) throw new Error('Não foi possível carregar as solicitações de acesso.')

  const requests: AccessRequest[] = (data ?? []).map(request => ({
    id: request.id,
    fullName: request.full_name,
    email: request.email,
    whatsapp: request.whatsapp,
    goal: request.goal,
    createdAt: request.created_at,
  }))

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <section className="mx-auto max-w-5xl">
        <Link href="/nutricionista" className="mb-6 inline-flex items-center text-sm font-semibold text-slate-500 transition-colors hover:text-slate-900">
          <ArrowLeft className="mr-2 h-4 w-4" /> Painel do nutricionista
        </Link>
        <div className="mb-7 flex items-start gap-3">
          <span className="rounded-xl bg-blue-100 p-2.5 text-blue-700"><UserRoundCheck className="h-6 w-6" /></span>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Solicitações de acesso</h1>
            <p className="mt-1 text-sm text-slate-500">Aprove para incluir na sua carteira. Metas e hábitos pessoais já ficam disponíveis antes dessa etapa.</p>
          </div>
        </div>
        <AccessRequestQueue requests={requests} />
      </section>
    </main>
  )
}
