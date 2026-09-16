import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }))

import Home from '@/app/page'
import LoginPage from '@/app/login/page'
import SignUpPage from '@/app/cadastro/page'

test('offers self-registration from the landing and login entry points', () => {
  expect(renderToStaticMarkup(createElement(Home))).toContain('href="/cadastro"')
  expect(renderToStaticMarkup(createElement(LoginPage))).toContain('Criar acesso')
})

test('collects the contact and goal details needed for a self-service request', () => {
  const html = renderToStaticMarkup(createElement(SignUpPage))

  expect(html).toContain('name="whatsapp"')
  expect(html).toContain('name="goal"')
  expect(html).toContain('name="password"')
  expect(html).toContain('Solicitar acesso')
})
