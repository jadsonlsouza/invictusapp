import { expect, test } from '@playwright/test'
test('shows the temporary wordmark and login entry point', async ({ page }) => { await page.goto('/'); await expect(page.getByText('INVICTUS')).toBeVisible(); await expect(page.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/login') })
test('shows the login form', async ({ page }) => { await page.goto('/login'); await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible(); await expect(page.getByLabel('E-mail')).toBeVisible() })
test('redirects an unauthenticated visitor from a protected route', async ({ page }) => { await page.goto('/paciente'); await expect(page).toHaveURL((url) => url.pathname === '/login') })
