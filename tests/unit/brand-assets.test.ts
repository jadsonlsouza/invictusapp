import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import Home from '@/app/page'
import LoginPage from '@/app/login/page'
import manifest from '@/app/manifest'
import { PatientNav } from '@/components/diario/patient-nav'
import { AnamneseWizard } from '@/components/anamnese/new-wizard'

vi.mock('next/navigation', () => ({
  usePathname: () => '/paciente',
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/app/(app)/anamnese/actions', () => ({
  confirmIntakeUpload: vi.fn(),
  requestIntakeUpload: vi.fn(),
  saveAnamneseDraft: vi.fn(),
  submitAnamnese: vi.fn(),
}))

test('uses the approved white wordmark on the dark entry screen', () => {
  const html = renderToStaticMarkup(createElement(Home))
  expect(html).toContain('src="/brand/invictus-white.png"')
  expect(html).toContain('alt="Invictus Igor Menezes"')
})

test('uses the approved dark wordmark on the light login screen', () => {
  const html = renderToStaticMarkup(createElement(LoginPage))
  expect(html).toContain('src="/brand/invictus-dark.png"')
  expect(html).toContain('alt="Invictus Igor Menezes"')
})

test('uses the approved symbol in compact patient and intake headers', () => {
  const patientNav = renderToStaticMarkup(createElement(PatientNav, {
    patientName: 'Ana Silva',
    levelInfo: { level: 2, currentLevelXp: 20, nextLevelXpRequirement: 100, progressPercent: 20, totalXp: 120 },
    streak: 0,
    hasGoals: true,
  }))
  const intake = renderToStaticMarkup(createElement(AnamneseWizard, { initialData: {}, initialStep: 1 }))

  expect(patientNav).toContain('src="/brand/invictus-symbol.png"')
  expect(intake).toContain('src="/brand/invictus-symbol.png"')
})

test('declares the approved symbol as the installable app icon', () => {
  const icons = manifest().icons
  expect(icons).toEqual([
    { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ])
})
