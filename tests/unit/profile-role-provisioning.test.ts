import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { profileRoleForNewProfile } from '@/lib/auth/profile-role'

const migration = readFileSync(
  new URL('../../supabase/migrations/202609140001_profiles.sql', import.meta.url),
  'utf8',
)

test('provisions nutritionists only from protected app metadata', () => {
  expect(migration).toContain('public.profile_role_from_app_metadata(new.raw_app_meta_data)')
  expect(migration).not.toContain("new.raw_user_meta_data ->> 'role' = 'nutritionist'")
})

test('does not grant authenticated users a policy to create profiles', () => {
  expect(migration).not.toMatch(/create policy[\s\S]*on public\.profiles for insert[\s\S]*to authenticated/i)
})

test('prevents profile updates from changing an existing role', () => {
  expect(migration).toContain("role = (select role from public.profiles where id = auth.uid())")
})

test('does not promote a role provided through raw user metadata', () => {
  expect(profileRoleForNewProfile({
    appMetadata: {},
    userMetadata: { role: 'nutritionist' },
  })).toBe('patient')
})

test('accepts nutritionist only from app metadata', () => {
  expect(profileRoleForNewProfile({ appMetadata: { role: 'nutritionist' } })).toBe('nutritionist')
})

test('defaults missing and invalid app metadata roles to patient', () => {
  expect(profileRoleForNewProfile({})).toBe('patient')
  expect(profileRoleForNewProfile({ appMetadata: { role: 'admin' } })).toBe('patient')
  expect(profileRoleForNewProfile({ appMetadata: { role: ['nutritionist'] } })).toBe('patient')
})
