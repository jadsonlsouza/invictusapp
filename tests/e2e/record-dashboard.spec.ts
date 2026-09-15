import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { fortalezaDate } from '../../lib/domain/plans'

test('record routes require authentication and cron requires its secret', async ({ page, request }) => {
  await page.goto('/nutricionista/pacientes')
  await expect(page).toHaveURL(/\/login$/)
  expect((await request.get('/api/cron/plan-alerts')).status()).toBe(401)
})

test('PWA has install icons and a private-data-free offline shell on mobile', async ({ page, context, request }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.theme_color).toBe('#081A33')
  expect(manifest.display).toBe('standalone')
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true)
  await page.goto('/login')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.goto('/nutricionista/pacientes')
  await expect(page.getByRole('heading', { name: 'Você está offline' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  const cached = await page.evaluate(async () => { const keys = await caches.keys(); const entries = await Promise.all(keys.map(async key => (await (await caches.open(key)).keys()).map(request => new URL(request.url).pathname))); return entries.flat() })
  expect(cached).toEqual(['/offline.html'])
  await context.setOffline(false)
})

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const run = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, password = 'Record-test-456!'
const ownerEmail = `record-owner-${run}@example.test`, patientEmail = `record-patient-${run}@example.test`
let patientId = '', lastId = ''
const today = fortalezaDate(), dateLabel = today.split('-').reverse().join('/')
const cronSecret = process.env.CRON_SECRET ?? 'playwright-local-cron-secret'
async function login(page: Page, email: string) { await page.context().clearCookies(); await page.goto('/login'); await page.getByLabel('E-mail').fill(email); await page.getByLabel('Senha').fill(password); await page.getByRole('button', { name: 'Entrar', exact: true }).click(); await expect(page).toHaveURL(/\/(paciente|nutricionista)$/) }

test.describe('patient records with real Supabase', () => {
  test.skip(!url || !key || !serviceKey, 'Requires local Supabase and service-role environment; CI supplies them.')
  test.beforeAll(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const { data: owner, error: ownerError } = await admin.auth.admin.createUser({ email: ownerEmail, password, email_confirm: true, app_metadata: { role: 'nutritionist' } })
    if (ownerError || !owner.user) throw ownerError ?? new Error('Missing owner')
    const { data: patient, error: accountError } = await admin.auth.admin.createUser({ email: patientEmail, password, email_confirm: true })
    if (accountError || !patient.user) throw accountError ?? new Error('Missing patient')
    const endDate = new Date(`${today}T12:00:00Z`)
    endDate.setUTCDate(endDate.getUTCDate() + 7)
    const planStart = `${endDate.getUTCFullYear() - 4}${endDate.toISOString().slice(4, 10)}`
    const { data: id, error } = await admin.rpc('onboard_patient', { p_profile_id: patient.user.id, p_nutritionist_id: owner.user.id, p_name: 'Ágata Prontuário', p_email: patientEmail, p_whatsapp: '85999999999', p_start: planStart, p_months: 48 })
    if (error) throw error
    patientId = id
    const { error: intakeError } = await admin.rpc('complete_anamnese', { p_patient_id: id, p_data: { currentWeight: 82, goal: 'Melhorar a rotina', hasSurgery: true, surgeries: 'Cirurgia bariátrica' } })
    if (intakeError) throw intakeError
    const { data: feedback, error: feedbackError } = await admin.from('feedbacks').insert({ patient_id: id, cycle_key: '2026-W01', submitted_at: `${today}T15:00:00Z`, data: { fastingWeight: 79, notes: 'Registro do calendário', bowelFrequency: 'Diária', mostHungryMeal: 'Almoço', leastHungryMeal: 'Café da manhã', newMedication: true, medicationDetails: 'Prescrição recente', needsAdjustment: true, adjustmentDetails: 'Mais opções de lanche' } }).select('id').single()
    if (feedbackError) throw feedbackError
    lastId = feedback.id
    const olderDate = new Date(`${today}T15:00:00Z`)
    olderDate.setUTCDate(olderDate.getUTCDate() - 60)
    const { error: olderError } = await admin.from('feedbacks').insert({ patient_id: id, cycle_key: '2026-W02', submitted_at: olderDate.toISOString(), data: { fastingWeight: 85 } })
    if (olderError) throw olderError
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64')
    for (const [kind, path, table] of [['front', `${id}/anamnese/front.png`, 'anamnese_media'], ['front', `${id}/feedback/2026-W01/front-test.png`, 'feedback_media'], ['diary', `${id}/feedback/2026-W01/diary-test.png`, 'feedback_media']] as const) {
      const { error: uploadError } = await admin.storage.from('clinical-media').upload(path, png, { contentType: 'image/png' })
      if (uploadError) throw uploadError
      const { error: mediaError } = await admin.from(table).insert({ patient_id: id, kind, path, mime: 'image/png', size_bytes: png.length, ...(table === 'feedback_media' ? { feedback_id: lastId, cycle_key: '2026-W01' } : {}) })
      if (mediaError) throw mediaError
    }
  })
  test('filters, intake baseline, green calendar answers, signed default photos and both alert dashboards', async ({ page, request }) => {
    const firstRun = await request.get('/api/cron/plan-alerts', { headers: { authorization: `Bearer ${cronSecret}` } })
    expect(firstRun.status()).toBe(200)
    const secondRun = await request.get('/api/cron/plan-alerts', { headers: { authorization: `Bearer ${cronSecret}` } })
    expect(await secondRun.json()).toEqual({ created: 0 })
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const { data: alerts, error: alertsError } = await admin.from('notifications').select('id').eq('patient_id', patientId).eq('kind', 'plan_expiring_7_days')
    expect(alertsError).toBeNull()
    expect(alerts).toHaveLength(2)
    await page.setViewportSize({ width: 390, height: 844 })
    await login(page, ownerEmail)
    await expect(page.getByText(/O plano de Ágata Prontuário vence em/)).toBeVisible()
    await page.getByRole('link', { name: 'Pacientes', exact: true }).click()
    await page.getByLabel('Buscar paciente').fill('agata')
    await page.getByLabel('Condição clínica').selectOption('Cirurgias')
    await expect(page.getByRole('link', { name: 'Ágata Prontuário' })).toBeVisible()
    await page.getByLabel('Status do plano').selectOption('expired')
    await expect(page.getByText('Nenhum paciente corresponde aos filtros.')).toBeVisible()
    await page.getByLabel('Status do plano').selectOption('expiring')
    await page.getByRole('link', { name: 'Ágata Prontuário' }).click()
    await expect(page).toHaveURL(new RegExp(`/pacientes/${patientId}$`))
    await expect(page.getByText('Variação desde a anamnese: -3 kg')).toBeVisible()
    await expect(page.getByText('Cirurgia bariátrica')).toBeVisible()
    await expect(page.getByText('Sem sinalizações informadas.')).toHaveCount(0)
    await expect(page.getByText('Média de peso em jejum: 82 kg (2 observações).')).toBeVisible()
    await page.getByLabel('Período da evolução').selectOption('30')
    await expect(page.getByText('Média de peso em jejum: 79 kg (1 observações).')).toBeVisible()
    await expect(page.getByText('Variação no período: dados insuficientes')).toBeVisible()
    await expect(page.getByText(/Regularidade: 1 de/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Função intestinal', exact: true }).getByText('Atual no período: Diária')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Novas medicações', exact: true }).getByText(/Prescrição recente/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Pedidos de ajuste alimentar', exact: true }).getByText(/Mais opções de lanche/)).toBeVisible()
    const day = page.getByRole('button', { name: `${dateLabel} — feedback recebido`, exact: true })
    await expect(day).toHaveClass('feedback-day')
    await day.click()
    await expect(page.getByText('Registro do calendário')).toBeVisible()
    await expect(page.getByRole('img', { name: 'Imagem do diário alimentar', exact: true })).toBeVisible()
    await expect.poll(() => page.getByRole('img', { name: 'Imagem do diário alimentar', exact: true }).evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(page.getByLabel('Registro inicial', { exact: true })).toHaveValue('intake')
    await expect(page.getByLabel('Registro final', { exact: true })).toHaveValue(lastId)
    const comparison = page.getByRole('region', { name: 'Comparação de fotos', exact: true })
    await expect(comparison.locator('.comparison-photo')).toHaveCount(2)
    for (const photo of await comparison.locator('.comparison-photo').all()) { await expect(photo).toHaveAttribute('src', /\/object\/sign\/clinical-media\/.+token=/); await expect.poll(() => photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0) }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await login(page, patientEmail)
    await expect(page.getByText(/O plano de Ágata Prontuário vence em/)).toBeVisible()
  })
})
