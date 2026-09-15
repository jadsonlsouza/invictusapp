import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const migration = readFileSync(
  new URL('../../supabase/migrations/202609140001_profiles.sql', import.meta.url),
  'utf8',
)

test('provisions nutritionists only from protected app metadata', () => {
  expect(migration).toContain("new.raw_app_meta_data ->> 'role' = 'nutritionist'")
  expect(migration).not.toContain("new.raw_user_meta_data ->> 'role' = 'nutritionist'")
})

test('does not grant authenticated users a policy to create profiles', () => {
  expect(migration).not.toMatch(/create policy[\s\S]*on public\.profiles for insert[\s\S]*to authenticated/i)
})

test('prevents profile updates from changing an existing role', () => {
  expect(migration).toContain("role = (select role from public.profiles where id = auth.uid())")
})
