import { test, expect } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const configured = !!url && !!key && !!serviceKey
const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const ownerEmail = `nutritionist-${runId}@example.test`
const patientEmail = `intake-${runId}@example.test`
const testPassword = 'Intake-test-456!'
let ownerId = ''

test('intake and onboarding routes require authentication', async ({ page }) => {
  await page.goto('/anamnese')
  await expect(page).toHaveURL(/\/login$/)
  await page.goto('/nutricionista/pacientes/novo')
  await expect(page).toHaveURL(/\/login$/)
})

test.describe('real Supabase intake', () => {
  test.skip(!configured, 'Requires a local Supabase stack and service-role environment; CI provides them.')
  test.beforeAll(async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const { data, error } = await admin.auth.admin.createUser({ email: ownerEmail, password: testPassword, email_confirm: true, app_metadata: { role: 'nutritionist' } })
    if (error || !data.user) throw error ?? new Error('Fixture account missing')
    ownerId = data.user.id
  })

  test('nutritionist onboards patient; patient resumes draft, uploads PDF and completes ten steps', async ({ page }) => {
    test.setTimeout(120_000)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/login')
    await page.getByLabel('E-mail').fill(ownerEmail)
    await page.getByLabel('Senha').fill(testPassword)
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/nutricionista$/)
    await page.goto('/nutricionista/pacientes/novo')
    await page.getByLabel('Nome completo').fill('Paciente de teste')
    await page.getByLabel('E-mail').fill(patientEmail)
    await page.getByLabel('WhatsApp com DDD').fill('85999999999')
    await page.getByRole('button', { name: 'Cadastrar paciente' }).click()
    await expect(page.getByRole('heading', { name: 'Paciente cadastrado' })).toBeVisible()
    await page.context().clearCookies()
    await page.goto('/login')
    await page.getByLabel('E-mail').fill(patientEmail)
    await page.getByLabel('Senha').fill('teaminvictus')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    await expect(page).toHaveURL(/\/anamnese$/)
    await page.goto('/paciente')
    await expect(page).toHaveURL(/\/anamnese$/)
    await page.getByRole('button', { name: 'Começar', exact: true }).click()
    await page.getByLabel('Data de nascimento').fill('1990-05-01')
    await page.getByLabel('Profissão').fill('Professora')
    await page.getByRole('button', { name: 'Salvar rascunho' }).click()
    await expect(page.getByRole('status')).toContainText('Rascunho salvo')
    await page.reload()
    await expect(page.getByLabel('Profissão')).toHaveValue('Professora')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Peso atual (kg)', { exact: true }).fill('70')
    await page.getByLabel('Peso habitual (kg)', { exact: true }).fill('68')
    await page.getByLabel('Altura (cm)').fill('165')
    await page.getByLabel('Qual é seu objetivo?').fill('Melhorar composição corporal')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Tenho alguma doença diagnosticada').check()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByLabel('Doenças', { exact: true }).fill('Hipertensão')
    await page.getByRole('button', { name: 'Adicionar', exact: true }).click()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Tenho exames recentes').check()
    await page.getByLabel('Exame em PDF (opcional)').setInputFiles({ name: 'exam.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('not a PDF') })
    await expect(page.getByRole('alert')).toContainText('Formato inválido')
    await page.getByLabel('Exame em PDF (opcional)').setInputFiles({ name: 'exam.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj <</Type /Catalog>> endobj\n%%EOF') })
    await expect(page.getByText('Arquivo e rascunho salvos.')).toBeVisible()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Consumo de álcool e frequência').fill('Não consumo')
    await page.getByLabel('Tabagismo e frequência').fill('Não fumo')
    await page.getByLabel('Horas de sono por noite').fill('8')
    await page.getByLabel('Horário de dormir').fill('22:00')
    await page.getByLabel('Horário de acordar').fill('06:00')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Atividade física de sua preferência').fill('Caminhada')
    await page.getByLabel('Pratico atividade física atualmente').check()
    await page.getByLabel('Atividade atual', { exact: true }).fill('Corrida')
    await page.getByLabel('Dias por semana').fill('8.5')
    await page.getByLabel('Duração por sessão (minutos)').fill('601')
    await page.getByLabel('Pratico atividade física atualmente').uncheck()
    await expect(page.getByLabel('Dias por semana')).toHaveCount(0)
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Alimentação e restrições' })).toBeVisible()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByLabel('Fome habitual (0 a 10)').fill('5')
    await page.getByLabel('Consumo e vontade de doces').fill('Uma vez por semana')
    await page.getByLabel('Como é sua rotina alimentar? Inclua refeições e horários.').fill('Café às 7h, almoço ao meio-dia e jantar às 19h.')
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
    await page.getByRole('button', { name: 'Concluir anamnese' }).click()
    await expect(page).toHaveURL(/\/paciente$/)
  })

  test('a patient cannot sign another patient’s file or self-complete intake', async () => {
    const admin = createClient(url!, serviceKey!, { auth: { persistSession: false } })
    const email = `isolation-${runId}@example.test`
    const { data: account, error: accountError } = await admin.auth.admin.createUser({ email, password: testPassword, email_confirm: true })
    if (accountError || !account.user) throw accountError ?? new Error('Missing fixture')
    const { data: patientId, error } = await admin.rpc('onboard_patient', { p_profile_id: account.user.id, p_nutritionist_id: ownerId, p_name: 'Outro paciente', p_email: email, p_whatsapp: '85999999999', p_start: '2026-01-31', p_months: 12 })
    if (error) throw error
    const otherEmail = `other-${runId}@example.test`
    const { data: otherAccount, error: otherError } = await admin.auth.admin.createUser({ email: otherEmail, password: testPassword, email_confirm: true })
    if (otherError || !otherAccount.user) throw otherError ?? new Error('Missing second fixture')
    const { data: otherId, error: otherInsertError } = await admin.rpc('onboard_patient', { p_profile_id: otherAccount.user.id, p_nutritionist_id: ownerId, p_name: 'Paciente distinto', p_email: otherEmail, p_whatsapp: '85999999999', p_start: '2026-01-31', p_months: 12 })
    if (otherInsertError) throw otherInsertError
    const path = `${otherId}/anamnese/isolation.pdf`
    const { error: uploadError } = await admin.storage.from('clinical-media').upload(path, Buffer.from('%PDF-1.4\n%%EOF'), { contentType: 'application/pdf' })
    expect(uploadError).toBeNull()
    const client = createClient(url!, key!, { auth: { persistSession: false } })
    const { error: loginError } = await client.auth.signInWithPassword({ email, password: testPassword })
    expect(loginError).toBeNull()
    const { data: signed, error: denied } = await client.storage.from('clinical-media').createSignedUrl(path, 60)
    expect(signed).toBeNull()
    expect(denied).toBeTruthy()
    const { error: bypass } = await client.from('profiles').update({ anamnese_completed_at: new Date().toISOString() }).eq('id', account.user.id)
    expect(bypass).toBeTruthy()
    const { data: otherPatients } = await client.from('patients').select('id').neq('id', patientId)
    expect(otherPatients).toEqual([])
  })
})
