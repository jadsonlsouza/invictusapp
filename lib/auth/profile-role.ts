export type ProfileRole = 'patient' | 'nutritionist'

type AuthMetadata = {
  appMetadata?: unknown
  userMetadata?: unknown
}

export function profileRoleForNewProfile({ appMetadata }: AuthMetadata): ProfileRole {
  if (
    typeof appMetadata === 'object'
    && appMetadata !== null
    && !Array.isArray(appMetadata)
    && (appMetadata as Record<string, unknown>).role === 'nutritionist'
  ) {
    return 'nutritionist'
  }

  return 'patient'
}
