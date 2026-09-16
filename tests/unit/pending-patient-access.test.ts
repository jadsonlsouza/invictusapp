import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { PendingApprovalCard } from '@/components/patient/pending-approval-card'

test('shows that personal goals and habits remain available while approval is pending', () => {
  const html = renderToStaticMarkup(createElement(PendingApprovalCard, { status: 'pending' }))

  expect(html).toContain('Acesso em análise')
  expect(html).toContain('metas e hábitos')
  expect(html).toContain('acompanhamento clínico')
})

test('keeps personal use available after a request is rejected', () => {
  const html = renderToStaticMarkup(createElement(PendingApprovalCard, { status: 'rejected' }))

  expect(html).toContain('acesso pessoal continua disponível')
})
