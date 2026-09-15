import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { FeedbackDetails } from '@/components/insights/feedback-calendar'

it('opens recorded answers with all signed feedback media, including the food diary', () => {
  const html = renderToStaticMarkup(createElement(FeedbackDetails, { feedback: {
    id: 'feedback', submitted_at: '2026-09-15T15:00:00Z', data: { notes: 'Respostas deste envio' },
    media: [{ kind: 'front', url: 'https://example.test/front?token=signed' }, { kind: 'diary', url: 'https://example.test/diary?token=signed' }],
  } }))
  expect(html).toContain('Respostas deste envio')
  expect(html).toContain('Foto de frente')
  expect(html).toContain('Imagem do diário alimentar')
  expect(html).toContain('https://example.test/diary?token=signed')
})
