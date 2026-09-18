import { redirect } from 'next/navigation'
import { destinationFor } from '@/lib/auth/destination'
import { requireProfile, getAuthContext } from '@/lib/supabase/server'
import { getPatientProgress, getPatientGoals } from '@/lib/diario/queries'
import { PatientNav } from '@/components/diario/patient-nav'

export const dynamic = 'force-dynamic'

export default async function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const profile = await requireProfile()
  if (destinationFor(profile) !== '/paciente') redirect(destinationFor(profile))

  const { supabase, user, profile: userProfile } = await getAuthContext()
  if (!user) redirect('/login')

  const [progress, goals] = await Promise.all([
    getPatientProgress(supabase, user.id),
    getPatientGoals(supabase, user.id),
  ])

  const patientName = userProfile?.full_name || user.email?.split('@')[0] || 'Guerreiro'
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
