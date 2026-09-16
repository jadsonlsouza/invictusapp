import { expect, test } from 'vitest'
import { destinationFor } from '@/lib/auth/destination'

test('routes an incomplete patient straight to their goals', () => {
  expect(destinationFor({ role: 'patient', anamneseCompletedAt: null })).toBe('/paciente')
})

test('routes a nutritionist to the dashboard', () => {
  expect(destinationFor({ role: 'nutritionist', anamneseCompletedAt: null })).toBe('/nutricionista')
})

test('routes a completed patient to the patient area', () => {
  expect(
    destinationFor({ role: 'patient', anamneseCompletedAt: '2026-09-14T12:00:00.000Z' }),
  ).toBe('/paciente')
})

test('routes a missing profile to login', () => {
  expect(destinationFor(null)).toBe('/login')
})
