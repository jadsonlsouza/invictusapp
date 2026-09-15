import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { CreatePatientForm } from '@/components/patients/create-patient-form'

export default function NewPatientPage() {
  return (
    <main className="bg-slate-50 min-h-screen p-4 md:p-8 flex flex-col items-center">
      <div className="w-full max-w-2xl mb-6">
        <Link 
          href="/nutricionista/pacientes" 
          className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar para pacientes
        </Link>
      </div>
      
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="bg-slate-900 p-6 text-white">
          <p className="text-slate-400 text-xs font-semibold tracking-wider uppercase mb-1">INVICTUS / PACIENTES</p>
          <h1 className="text-2xl font-bold">Novo Paciente</h1>
          <p className="text-slate-300 mt-2">Organize o acompanhamento desde o primeiro dia.</p>
        </div>
        
        <div className="p-6 md:p-8">
          <CreatePatientForm />
        </div>
      </div>
    </main>
  )
}
