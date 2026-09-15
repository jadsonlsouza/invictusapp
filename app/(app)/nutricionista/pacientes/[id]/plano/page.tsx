import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Calendar, Clock, History, User } from 'lucide-react'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { RenewPlanForm, type CurrentPlanData } from '@/components/patients/renew-plan-form'
import { displayDate } from '@/lib/insights/metrics'
import { fortalezaDate, planStatus } from '@/lib/domain/plans'

export const dynamic = 'force-dynamic'

export default async function PatientPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound()
  const { supabase, user } = await requireClinicalUser('nutritionist')

  const { data: patient } = await supabase
    .from('patients')
    .select('id, full_name, email, whatsapp')
    .eq('id', id)
    .eq('nutritionist_id', user.id)
    .single()

  if (!patient) notFound()

  const { data: plans, error } = await supabase
    .from('plans')
    .select('id, start_date, end_date, duration_months, billing_reference, created_at')
    .eq('patient_id', id)
    .order('created_at', { ascending: false })

  if (error) throw new Error('Não foi possível carregar os planos.')

  const latest = plans?.[0] as CurrentPlanData | undefined
  const today = fortalezaDate()

  return (
    <main className="bg-slate-50 min-h-screen py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <Link 
            href={`/nutricionista/pacientes/${id}`}
            className="inline-flex items-center text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar ao Prontuário
          </Link>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Invictus Gestão
          </span>
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            Gerenciamento de Plano · {patient.full_name}
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Renove o período de acompanhamento, adicione mais tempo e acompanhe o histórico de contratos.
          </p>
        </div>

        {/* Formulário de Renovação e Adição de Tempo */}
        {latest ? (
          <RenewPlanForm 
            patientId={id}
            patientName={patient.full_name}
            patientWhatsapp={patient.whatsapp}
            previousPlanId={latest.id}
            currentPlan={latest}
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500">
            Nenhum plano cadastrado para este paciente.
          </div>
        )}

        {/* Histórico de Períodos e Contratos */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <History className="w-5 h-5 text-slate-600" />
            <h3 className="text-lg font-bold text-slate-900">Histórico de Contratos e Períodos</h3>
          </div>

          {plans && plans.length > 0 ? (
            <div className="space-y-3">
              {plans.map((p, idx) => {
                const isCurrent = idx === 0
                const status = planStatus(p.end_date, today)

                return (
                  <div 
                    key={p.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCurrent 
                        ? 'bg-blue-50/40 border-blue-200' 
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs ${
                        isCurrent ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        #{plans.length - idx}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {displayDate(p.start_date)} → {displayDate(p.end_date)}
                          </p>
                          {isCurrent && (
                            <span className="text-[10px] font-extrabold uppercase bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                              Vigente
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Duração: {p.duration_months} {p.duration_months === 1 ? 'mês' : 'meses'}
                          {p.billing_reference ? ` · ${p.billing_reference}` : ''}
                        </p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold self-start sm:self-auto ${
                      status.status === 'active' 
                        ? 'bg-emerald-100 text-emerald-800' 
                        : status.status === 'expiring'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {status.status === 'active' ? 'Ativo' : status.status === 'expiring' ? 'Vence em breve' : 'Encerrado'}
                    </span>
                  </div>
                )
              })}
            </div>
          ) : (
            <p className="text-sm text-slate-400">Nenhum histórico disponível.</p>
          )}
        </div>

      </div>
    </main>
  )
}
