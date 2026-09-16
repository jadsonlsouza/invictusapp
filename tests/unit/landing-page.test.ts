import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import Home from '@/app/page'

test('presents the Invictus consultation summary before the system entry point', () => {
  const html = renderToStaticMarkup(createElement(Home))

  expect(html).toContain('Nutrição clínica e esportiva')
  expect(html).toContain('Plano Essencial')
  expect(html).toContain('Plano Essencial + Treino')
  expect(html).toContain('Plano Vital')
  expect(html).toContain('href="/login"')
  expect(html).toContain('Entrar no sistema')
})
