import { expect, it } from 'vitest'
import { clinicalFlags, currentPlan, recordPlanStatus } from '@/lib/insights/patients'
it('keeps the current period visible after a future renewal is scheduled', () => {
  const active = { id: 'current', start_date: '2026-09-01', end_date: '2026-10-01', duration_months: 1 }
  const future = { id: 'next', start_date: '2026-10-02', end_date: '2026-11-02', duration_months: 1 }
  expect(currentPlan([future, active], '2026-09-24')).toEqual(active)
  expect(recordPlanStatus(active, '2026-09-24')).toBe('expiring')
  expect(recordPlanStatus(future, '2026-09-24')).toBe('scheduled')
  expect(recordPlanStatus(undefined, '2026-09-24')).toBe('none')
})
it('does not show stale conditional answers as clinical flags', () => {
  expect(clinicalFlags({ hasAllergy: false, allergies: ['Leite'], hasDisease: true, diseases: ['Hipertensão'] })).toEqual([{ label: 'Doenças', detail: 'Hipertensão' }])
})
it('shows surgery-only intake as a clinical flag and omits disabled surgery details', () => {
  expect(clinicalFlags({ hasSurgery: true, surgeries: 'Cirurgia bariátrica' })).toEqual([{ label: 'Cirurgias', detail: 'Cirurgia bariátrica' }])
  expect(clinicalFlags({ hasSurgery: false, surgeries: 'Informação antiga' })).toEqual([])
})
