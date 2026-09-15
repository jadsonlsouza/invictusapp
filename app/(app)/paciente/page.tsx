import Link from 'next/link'
import { requireClinicalUser } from '@/lib/auth/clinical'
import { PlanAlerts } from '@/components/insights/plan-alerts'
import { MessageSquare, LogOut, Bell, User } from 'lucide-react'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export const dynamic = 'force-dynamic'

export default async function PatientPage() {
  const { user } = await requireClinicalUser('patient')
  
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll()
      }
    }
  )
  
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name')
    .eq('id', user.id)
    .single()
    
  const patientName = profile?.full_name || user.email || 'Paciente'

  return (
    <main className="bg-slate-50 min-h-screen p-4 md:p-8 font-sans">
      <header className="max-w-4xl mx-auto flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-800">Olá, {patientName}</h1>
          <p className="text-slate-500">Bem-vindo(a) de volta!</p>
        </div>
        <div className="flex items-center gap-3">
          <Link 
            href="/paciente/perfil" 
            className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 rounded-xl hover:bg-slate-100 hover:text-blue-600 transition-colors shadow-sm border border-slate-200 font-semibold text-sm"
          >
            <User size={16} className="text-blue-600" />
            <span>Meu Perfil</span>
          </Link>
          <form action="/auth/logout" method="POST">
            <button type="submit" className="flex items-center gap-2 px-4 py-2 bg-white text-slate-600 rounded-xl hover:bg-rose-50 hover:text-rose-600 transition-colors shadow-sm border border-slate-200 font-medium text-sm cursor-pointer">
              <LogOut size={16} />
              <span className="hidden md:inline">Sair</span>
            </button>
          </form>
        </div>
      </header>

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <Link href="/paciente/feedback" className="group">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col items-start hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <MessageSquare size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">Enviar Feedback Semanal</h2>
            <p className="text-slate-500 flex-1">
              Compartilhe como foi sua semana, suas dificuldades e conquistas com seu nutricionista.
            </p>
            <div className="mt-4 text-blue-600 font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
              Preencher agora &rarr;
            </div>
          </div>
        </Link>

        <Link href="/paciente/perfil" className="group">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col items-start hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <User size={24} />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">Meu Perfil & Objetivos</h2>
            <p className="text-slate-500 flex-1">
              Atualize seu objetivo clínico, foto de perfil, medidas corporais e senha de acesso.
            </p>
            <div className="mt-4 text-indigo-600 font-semibold flex items-center gap-1 group-hover:gap-2 transition-all">
              Gerenciar perfil &rarr;
            </div>
          </div>
        </Link>
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-2 mb-4">
          <Bell size={20} className="text-slate-400" />
          <h2 className="text-lg font-semibold text-slate-700">Avisos e Lembretes</h2>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
          <PlanAlerts recipientId={user.id} />
        </div>
      </div>
    </main>
  )
}
