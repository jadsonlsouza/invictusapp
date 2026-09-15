import { expect, it, vi, afterEach } from 'vitest'
import { shouldAlert, planAlertRows, planAlertMessage } from '@/lib/domain/alerts'

it('refreshes the countdown after creation, through the inclusive expiration date', () => {
  expect(planAlertMessage('Ana', '2026-10-31', '2026-10-24')).toContain('Faltam 7 dias')
  expect(planAlertMessage('Ana', '2026-10-31', '2026-10-26')).toContain('Faltam 5 dias')
  expect(planAlertMessage('Ana', '2026-10-31', '2026-10-30')).toContain('Falta 1 dia')
  expect(planAlertMessage('Ana', '2026-10-31', '2026-10-31')).toContain('Vence hoje')
})

afterEach(() => vi.unstubAllEnvs())
it('alerts at exactly seven calendar days, including month/year boundaries', () => {
  expect(shouldAlert('2026-10-24', '2026-10-31')).toBe(true)
  expect(shouldAlert('2026-12-28', '2027-01-04')).toBe(true)
  expect(shouldAlert('2026-10-25', '2026-10-31')).toBe(false)
  expect(shouldAlert('2026-10-23', '2026-10-31')).toBe(false)
  expect(() => shouldAlert('2026-02-30', '2026-03-07')).toThrow()
})
it('deduplicates each recipient/plan/type using the immutable plan end as the window', () => {
  const plan = { id: 'plan-1', patient_id: 'patient-1', end_date: '2026-10-31', patients: { profile_id: 'patient-profile', nutritionist_id: 'owner', full_name: 'Ana' } }
  const rows = planAlertRows([plan, plan], '2026-10-24')
  expect(rows).toHaveLength(2)
  expect(rows.map(row => row.recipient_id)).toEqual(['patient-profile', 'owner'])
  expect(rows[0].window_date).toBe('2026-10-31')
  expect(planAlertRows([plan], '2026-10-24', rows)).toEqual([])
  expect(planAlertRows([plan], '2026-10-25')).toEqual([])
})
