import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ clinical: vi.fn(), admin: vi.fn(), rpc: vi.fn(), from: vi.fn(), signedUpload: vi.fn(), download: vi.fn() }))
vi.mock('@/lib/auth/clinical', () => ({ requireClinicalUser: mock.clinical }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: mock.admin }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { submitFeedback, submitFeedbackAction, requestFeedbackUpload } from '@/app/(app)/paciente/feedback/actions'
import { completeWeeklyReview } from '@/app/(app)/nutricionista/feedbacks/actions'

const patientId = '11111111-1111-4111-8111-111111111111'
const data = { fastingWeight: 75, adherence: 100, sleepHours: 8, sleepQuality: 8, appetite: 5, mostHungryMeal: 'Almoço', leastHungryMeal: 'Jantar', waterLiters: 2.5, bowelFrequency: 'Diária', trainingPerformance: 8, cardioDays: 0, newMedication: false, needsAdjustment: false }

function query(result: unknown) {
  const chain: Record<string, unknown> = {}
  for (const method of ['select', 'eq', 'lte', 'gte', 'limit']) chain[method] = () => chain
  chain.single = chain.maybeSingle = async () => result
  return chain
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-09-14T12:00:00-03:00'))
  mock.clinical.mockResolvedValue({ user: { id: 'user-id' }, profile: { anamnese_completed_at: '2026-09-01' }, supabase: { from: mock.from } })
  mock.from.mockImplementation(table => query({ data: table === 'patients' ? { id: patientId } : { id: 'plan-id' }, error: null }))
  mock.admin.mockReturnValue({ rpc: mock.rpc, storage: { from: () => ({ createSignedUploadUrl: mock.signedUpload, download: mock.download }) } })
  mock.rpc.mockResolvedValue({ error: null })
})

afterEach(() => vi.useRealTimers())

describe('feedback server boundary', () => {
  it('does not expose unexpected internal errors or infer replacement from their text', async () => {
    mock.rpc.mockRejectedValue(new Error('Já existe internal database detail'))
    const result = await submitFeedbackAction({ data, cycleKey: '2026-W38' })
    expect(result).toEqual({ ok: false, error: expect.stringContaining('tente novamente'), requiresReplacement: false })
    expect(JSON.stringify(result)).not.toContain('internal database detail')
  })
  it('returns plan expiry and changed-cycle errors as data and allows a successful retry', async () => {
    mock.rpc.mockResolvedValue({ error: { message: 'ACTIVE_PLAN_REQUIRED' } })
    await expect(submitFeedbackAction({ data, cycleKey: '2026-W38' })).resolves.toEqual({ ok: false, error: expect.stringContaining('plano ativo'), requiresReplacement: false })
    await expect(submitFeedbackAction({ data, cycleKey: '2026-W37' })).resolves.toEqual({ ok: false, error: expect.stringContaining('semana mudou'), requiresReplacement: false })
    mock.rpc.mockResolvedValue({ error: null })
    await expect(submitFeedbackAction({ data, cycleKey: '2026-W38', replaceExisting: true })).resolves.toEqual({ ok: true })
  })
  it('returns duplicate confirmation as data so production error sanitizing cannot hide it', async () => {
    mock.rpc.mockResolvedValue({ error: { message: 'FEEDBACK_EXISTS' } })
    const result = await submitFeedbackAction({ data, cycleKey: '2026-W38' })
    expect(result).toEqual({ ok: false, error: expect.stringContaining('Já existe'), requiresReplacement: true })
  })
  it('rejects an expired plan before submitting or issuing upload access', async () => {
    mock.from.mockImplementation(table => query({ data: table === 'patients' ? { id: patientId } : null, error: null }))
    await expect(submitFeedback({ data, cycleKey: '2026-W38' })).rejects.toThrow('plano ativo')
    await expect(requestFeedbackUpload({ kind: 'front', mime: 'image/jpeg', size: 100 })).rejects.toThrow('plano ativo')
    expect(mock.admin).not.toHaveBeenCalled()
  })
  it('accepts feedback from a patient who has not completed the optional intake', async () => {
    mock.clinical.mockResolvedValue({ user: { id: 'user-id' }, profile: { anamnese_completed_at: null }, supabase: { from: mock.from } })
    await expect(submitFeedback({ data, cycleKey: '2026-W38' })).resolves.toBeUndefined()
    expect(mock.rpc).toHaveBeenCalledWith('submit_weekly_feedback', expect.objectContaining({ p_patient_id: patientId, p_cycle: '2026-W38' }))
  })
  it('accepts Monday early submission and derives identity from the authenticated user', async () => {
    await submitFeedback({ data, cycleKey: '2026-W38', patientId: 'forged' })
    expect(mock.rpc).toHaveBeenCalledWith('submit_weekly_feedback', expect.objectContaining({ p_patient_id: patientId, p_cycle: '2026-W38', p_replace: false }))
  })
  it('requires explicit replacement and preserves a failed submission for retry', async () => {
    mock.rpc.mockResolvedValue({ error: { message: 'FEEDBACK_EXISTS' } })
    await expect(submitFeedback({ data, cycleKey: '2026-W38' })).rejects.toThrow('Já existe')
    mock.rpc.mockResolvedValue({ error: null })
    await submitFeedback({ data, cycleKey: '2026-W38', replaceExisting: true })
    expect(mock.rpc).toHaveBeenLastCalledWith('submit_weekly_feedback', expect.objectContaining({ p_replace: true }))
  })
  it('rejects a form opened in another week', async () => {
    await expect(submitFeedback({ data, cycleKey: '2026-W37' })).rejects.toThrow('semana mudou')
    expect(mock.rpc).not.toHaveBeenCalled()
  })
  it('rejects another patient media before downloading', async () => {
    await expect(submitFeedback({ data: { ...data, media: [{ kind: 'front', path: '22222222-2222-4222-8222-222222222222/feedback/2026-W38/front-file.jpg', mime: 'image/jpeg' }] }, cycleKey: '2026-W38' })).rejects.toThrow('Arquivo inválido')
    expect(mock.download).not.toHaveBeenCalled()
  })
  it('uses the nutritionist session in the atomic review operation', async () => {
    await completeWeeklyReview('33333333-3333-4333-8333-333333333333')
    expect(mock.clinical).toHaveBeenCalledWith('nutritionist')
    expect(mock.rpc).toHaveBeenCalledWith('complete_weekly_review', { p_task_id: '33333333-3333-4333-8333-333333333333', p_nutritionist_id: 'user-id' })
  })
})
