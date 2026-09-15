import { redirect } from 'next/navigation'
import { destinationFor } from '@/lib/auth/destination'
import { requireProfile, createClient } from '@/lib/supabase/server'
import { getUserProgress, getUserGoals } from '@/lib/diario/service'
import { PatientNav } from '@/components/diario/patient-nav'

export const dynamic = 'force-dynamic'

export default async function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile()
  if (destinationFor(profile) !== '/paciente') redirect(destinationFor(profile))

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const [progress, goals, userProfile] = await Promise.all([
    getUserProgress(supabase, user.id),
    getUserGoals(supabase, user.id),
    supabase.from('profiles').select('full_name').eq('id', user.id).maybeSingle(),
  ])

  const patientName = userProfile.data?.full_name || user.email?.split('@')[0] || 'Guerreiro'
  const hasGoals = !!goals

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col md:flex-row antialiased selection:bg-amber-500 selection:text-slate-950">
      <PatientNav
        patientName={patientName}
        levelInfo={progress.levelInfo}
        streak={progress.streak}
        hasGoals={hasGoals}
      />
      <main className="flex-1 md:pl-64 pb-20 md:pb-8 w-full max-w-full overflow-x-hidden">
        {children}
      </main>
    </div>
  )
}
