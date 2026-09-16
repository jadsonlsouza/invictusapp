import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock('@/app/(app)/nutricionista/solicitacoes/actions', () => ({
  approveAccessRequest: vi.fn(),
  rejectAccessRequest: vi.fn(),
}))

import { AccessRequestQueue } from '@/components/nutritionist/access-request-queue'

test('renders each pending request with approval and rejection actions', () => {
  const html = renderToStaticMarkup(createElement(AccessRequestQueue, {
    requests: [{
      id: '11111111-1111-4111-8111-111111111111',
      fullName: 'Ana Silva',
      email: 'ana@example.com',
      whatsapp: '85999999999',
      goal: 'Mais constância',
      createdAt: '2026-09-16T12:00:00.000Z',
    }],
  }))

  expect(html).toContain('Ana Silva')
  expect(html).toContain('Aprovar acesso')
  expect(html).toContain('Recusar')
  expect(html).toContain('Mais constância')
})
