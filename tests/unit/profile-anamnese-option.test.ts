import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

vi.mock('@/app/(app)/paciente/perfil/actions', () => ({
  updatePatientProfileAction: vi.fn(),
  updatePatientPasswordAction: vi.fn(),
}))

import { PatientProfileManager } from '@/components/patient/profile-manager'

const baseData = {
  fullName: 'Paciente Invictus',
  email: 'paciente@invictus.com',
  whatsapp: '85999999999',
  goal: 'Construir consistência',
}

test('offers the optional intake from the patient profile when it is pending', () => {
  const html = renderToStaticMarkup(createElement(PatientProfileManager, {
    initialData: { ...baseData, anamneseCompleted: false },
  }))

  expect(html).toContain('Anamnese opcional')
  expect(html).toContain('Preencher agora')
  expect(html).toContain('href="/anamnese"')
})

test('shows the completed intake state without offering a duplicate form', () => {
  const html = renderToStaticMarkup(createElement(PatientProfileManager, {
    initialData: { ...baseData, anamneseCompleted: true },
  }))

  expect(html).toContain('Anamnese concluída')
  expect(html).not.toContain('Preencher agora')
})
