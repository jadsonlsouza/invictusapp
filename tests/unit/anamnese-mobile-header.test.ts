import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { AnamneseWizard } from '@/components/anamnese/new-wizard'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock('@/app/(app)/anamnese/actions', () => ({
  confirmIntakeUpload: vi.fn(),
  requestIntakeUpload: vi.fn(),
  saveAnamneseDraft: vi.fn(),
  submitAnamnese: vi.fn(),
}))

test('shows an identifiable progress header for a new patient on mobile', () => {
  const html = renderToStaticMarkup(createElement(AnamneseWizard, { initialData: {}, initialStep: 3 }))

  const mobileHeader = html.match(/<header[^>]*aria-label="Anamnese inicial"[^>]*>([\s\S]*?)<\/header>/)?.[1]
  expect(mobileHeader).toBeDefined()
  expect(mobileHeader).toContain('Anamnese inicial')
  expect(mobileHeader).toContain('Etapa 3 de 10')
})
