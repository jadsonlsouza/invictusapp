import { test, expect, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { fortalezaDate } from '../../lib/domain/plans'
import { cycleKeyFor } from '../../lib/domain/feedback-cycle'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const configured = !!url && !!key && !!serviceKey
const run = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const password = 'Feedback-test-456!'
const ownerEmail = `feedback-owner-${run}@example.test`
const patientEmail = `feedback-patient-${run}@example.test`
const expiredEmail = `feedback-expired-${run}@example.test`
const patientName = `Paciente Feedback ${run}`
let patientId = ''

async function login(page: Page, email: string) {
  await page.context().clearCookies()
  await page.goto('/login')
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Senha').fill(password)
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page).toHaveURL(/\/(paciente|nutricionista)$/)
}

test('feedback and review routes require a session', async ({ page }) => {
  await page.goto('/paciente/feedback')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/nutricionista/feedbacks')
  await expect(page).toHaveURL(/\/login$/)
})

test.describe('weekly feedback with real Supabase', () => {
  test.skip(!configured, 'Requires local Supabase and its service-role environment; CI supplies them.')
  test.beforeAll(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const { data: owner, error } = await admin.auth.admin.createUser({ email: ownerEmail, password, email_confirm: true, app_metadata: { role: 'nutritionist' } })
    if (error || !owner.user) throw error ?? new Error('Missing owner fixture')
    for (const [email, name, start, months] of [[patientEmail, patientName, fortalezaDate(), 12], [expiredEmail, 'Paciente Vencido', '2020-01-01', 1]] as const) {
      const { data: account, error: accountError } = await admin.auth.admin.createUser({ email, password, email_confirm: true })
      if (accountError || !account.user) throw accountError ?? new Error('Missing patient fixture')
      const { data: id, error: onboardError } = await admin.rpc('onboard_patient', { p_profile_id: account.user.id, p_nutritionist_id: owner.user.id, p_name: name, p_email: email, p_whatsapp: '85999999999', p_start: start, p_months: months })
      if (onboardError) throw onboardError
      const { error: completionError } = await admin.rpc('complete_anamnese', { p_patient_id: id, p_data: {} })
      if (completionError) throw completionError
      if (email === patientEmail) patientId = id
    }
  })

  test('eight steps allow early feedback; replacement requires confirmation; checklist and WhatsApp work', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await login(page, ownerEmail)
    await page.goto('/nutricionista/feedbacks')
    const pendingRow = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: patientName, exact: true }) })
    await expect(pendingRow.getByText('pendente', { exact: true })).toBeVisible()
    await expect(pendingRow.getByRole('checkbox')).toBeDisabled()
    await login(page, patientEmail)
    await page.goto('/paciente/feedback')
    await expect(page.getByText('Você pode enviar antecipadamente', { exact: false })).toBeVisible()
    await expect(page.getByRole('progressbar', { name: 'Progresso do feedback' })).toHaveAttribute('value', '0')
    expect(await page.getByRole('list', { name: 'Etapas do feedback' }).ariaSnapshot()).toContain('Peso em jejum')
    await page.getByLabel('Peso em jejum (kg)').fill('75.5')
    await page.getByRole('button', { name: 'Aumentar Peso em jejum (kg)', exact: true }).click()
    await expect(page.getByLabel('Peso em jejum (kg)', { exact: true })).toHaveValue('75.6')
    await page.getByRole('button', { name: 'Diminuir Peso em jejum (kg)', exact: true }).click()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Adesão ao plano', exact: true })).toBeFocused()
    await expect(page.getByRole('progressbar', { name: 'Progresso do feedback' })).toHaveAttribute('value', '1')
    await page.getByLabel('Adesão ao plano (%)').fill('90')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('motivo')
    await page.getByLabel('O que dificultou seguir o plano?').fill('Viagem no fim de semana')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Horas de sono por noite').fill('8')
    await page.getByLabel('Qualidade do sono (0 a 10)').fill('8')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Apetite (0 a 10)').fill('6')
    await page.getByLabel('Refeição com mais fome').fill('Almoço')
    await page.getByLabel('Refeição com menos fome').fill('Café da manhã')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Água por dia (litros)').fill('2.3')
    await page.getByLabel('Frequência intestinal').fill('Diária')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByLabel('Água por dia (litros)').fill('2.5')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Rendimento no treino (0 a 10)').fill('8')
    await page.getByLabel('Dias de cardio nesta semana').fill('3')
    await page.getByLabel('Minutos por sessão de cardio').fill('30')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Preciso de um ajuste no plano').check()
    await page.getByLabel('Qual ajuste você precisa?').fill('Trocar o lanche da tarde')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Imagem do diário alimentar (opcional)').setInputFiles({ name: 'diary.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jGZkAAAAASUVORK5CYII=', 'base64') })
    await expect(page.getByText('Imagem pronta.', { exact: false })).toBeVisible()
    // Another tab submits after this form opened: confirmation must arrive from
    // the server as data, including when Next.js sanitizes production exceptions.
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const { error: concurrentError } = await admin.rpc('submit_weekly_feedback', {
      p_patient_id: patientId, p_cycle: cycleKeyFor(new Date()), p_replace: false, p_media: [],
      p_data: { fastingWeight: 76, adherence: 100, sleepHours: 8, sleepQuality: 8, appetite: 5, mostHungryMeal: 'Almoço', leastHungryMeal: 'Jantar', waterLiters: 2, bowelFrequency: 'Diária', trainingPerformance: 8, cardioDays: 0, newMedication: false, needsAdjustment: false },
    })
    if (concurrentError) throw concurrentError
    await page.getByRole('button', { name: 'Enviar feedback', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('Já existe um feedback')
    await expect(page.getByLabel('Confirmo substituir o feedback desta semana')).not.toBeChecked()
    const concurrent = await admin.from('feedbacks').select('data').eq('patient_id', patientId).single()
    expect(concurrent.data?.data.fastingWeight).toBe(76)
    await page.getByLabel('Confirmo substituir o feedback desta semana').check()
    await page.getByRole('button', { name: 'Enviar feedback', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Feedback enviado' })).toBeVisible()

    await login(page, ownerEmail)
    await page.goto('/nutricionista/feedbacks')
    const row = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: patientName, exact: true }) })
    await expect(row.getByText('recebido', { exact: true })).toBeVisible()
    const staleReviewPage = await page.context().newPage()
    await staleReviewPage.goto('/nutricionista/feedbacks')
    const staleRow = staleReviewPage.getByRole('listitem').filter({ has: staleReviewPage.getByRole('heading', { name: patientName, exact: true }) })
    await expect(staleRow.getByText('recebido', { exact: true })).toBeVisible()
    const whatsapp = row.getByRole('link', { name: 'Abrir WhatsApp' })
    const href = new URL((await whatsapp.getAttribute('href'))!)
    expect(href.origin).toBe('https://wa.me')
    expect(href.pathname).toBe('/5585999999999')
    expect(href.searchParams.get('text')).toContain(`Olá, ${patientName}!`)
    await row.getByText('Respostas e imagens', { exact: true }).click()
    await expect(row.getByRole('link', { name: 'Ver Diário alimentar' })).toBeVisible()
    await row.getByRole('checkbox', { name: `Concluir revisão de ${patientName}` }).check()
    await expect(row.getByText('concluído', { exact: true })).toBeVisible()
    await page.reload()
    await expect(row.getByRole('checkbox')).toBeChecked()

    await login(page, patientEmail)
    await page.goto('/paciente/feedback')
    await page.getByLabel('Peso em jejum (kg)').fill('75.2')
    for (let i = 1; i < 8; i++) await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('button', { name: 'Enviar feedback', exact: true }).click()
    await expect(page.getByRole('alert')).toContainText('Confirme a substituição')
    const before = await admin.from('feedbacks').select('data').eq('patient_id', patientId).single()
    expect(before.data?.data.fastingWeight).toBe(75.5)
    await page.getByLabel('Confirmo substituir o feedback desta semana').check()
    await page.getByRole('button', { name: 'Enviar feedback', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Feedback enviado' })).toBeVisible()
    const after = await admin.from('feedbacks').select('data').eq('patient_id', patientId)
    expect(after.data).toHaveLength(1)
    expect(after.data?.[0].data.fastingWeight).toBe(75.2)
    await login(page, ownerEmail)
    await page.goto('/nutricionista/feedbacks')
    await expect(row.getByText('recebido', { exact: true })).toBeVisible()
    await expect(row.getByRole('checkbox')).not.toBeChecked()
    // This tab still displays the first submission. Even after the owner logs
    // back in, its old task identity must not complete the replacement.
    await staleRow.getByRole('checkbox', { name: `Concluir revisão de ${patientName}` }).click()
    await expect(staleRow.getByRole('alert')).toContainText('substituída')
    const stillUnreviewed = await admin.from('weekly_review_tasks').select('status, completed_at').eq('patient_id', patientId).single()
    expect(stillUnreviewed.data).toEqual({ status: 'recebido', completed_at: null })
    await staleReviewPage.close()
  })

  test('expired plan blocks the form while history remains available', async ({ page }) => {
    await login(page, expiredEmail)
    await page.goto('/paciente/feedback')
    await expect(page.getByRole('alert')).toContainText('plano não está ativo')
    await expect(page.getByRole('heading', { name: 'Seus últimos feedbacks' })).toBeVisible()
    await expect(page.getByLabel('Peso em jejum (kg)')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Enviar feedback' })).toHaveCount(0)
  })
})
