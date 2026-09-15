export type Profile = {
  role: 'patient' | 'nutritionist'
  anamneseCompletedAt: string | null
}

export function destinationFor(profile: Profile | null): string {
  if (!profile) return '/login'
  if (profile.role === 'nutritionist') return '/nutricionista'
  return profile.anamneseCompletedAt ? '/paciente' : '/anamnese'
}
