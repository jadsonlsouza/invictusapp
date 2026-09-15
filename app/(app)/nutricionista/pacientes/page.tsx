import Link from 'next/link'
import { ArrowLeft, UserPlus } from 'lucide-react'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { fortalezaDate } from '@/lib/domain/plans'
import { clinicalFlags, currentPlan, recordPlanStatus, type RecordPlan } from '@/lib/insights/patients'
import { PatientFilters, type PatientSummary } from '@/components/patients/filters'

export const dynamic = 'force-dynamic'

export default async function PatientsPage() {
  const { supabase, user } = await requireClinicalUser('nutritionist')
  const today = fortalezaDate()
  const patients: PatientSummary[] = []
  
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase
      .from('patients')
      .select('id, full_name, email, plans(id, start_date, end_date, duration_months), anamneses(data, completed_at)')
      .eq('nutritionist_id', user.id)
      .order('full_name')
      .order('id')
      .range(offset, offset + 499)
      
    if (error) throw new Error('Não foi possível carregar os pacientes.')
    
    for (const patient of data) {
      const intake = (Array.isArray(patient.anamneses) ? patient.anamneses[0] : patient.anamneses) as { data: Record<string, unknown>; completed_at: string | null } | null
      patients.push({
        id: patient.id,
        name: patient.full_name,
        email: patient.email,
        status: recordPlanStatus(currentPlan(patient.plans as RecordPlan[], today), today),
        flags: clinicalFlags(intake?.completed_at ? intake.data : {}).map(flag => flag.label)
      })
    }
    
    if (data.length < 500) break
  }
  
  return (
    <main className="bg-slate-50 min-h-screen">
      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Link 
              href="/nutricionista" 
              className="p-2 text-slate-500 hover:text-slate-900 bg-white rounded-full border border-slate-200 shadow-sm transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <h1 className="text-2xl font-bold text-slate-900">Meus Pacientes</h1>
          </div>
          <Link 
            href="/nutricionista/pacientes/novo" 
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm"
          >
            <UserPlus className="w-5 h-5" />
            <span>Cadastrar Paciente</span>
          </Link>
        </div>
        <PatientFilters patients={patients} />
      </div>
    </main>
  )
}
