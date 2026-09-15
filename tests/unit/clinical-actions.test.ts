import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  intake: vi.fn(), clinical: vi.fn(), admin: vi.fn(), revalidate: vi.fn(),
  rpc: vi.fn(), createUser: vi.fn(), deleteUser: vi.fn(), signedUpload: vi.fn(), download: vi.fn(),
  from: vi.fn(),
}))
vi.mock('@/lib/auth/clinical', () => ({ requireIntakePatient: mock.intake, requireClinicalUser: mock.clinical }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: mock.admin }))
vi.mock('next/cache', () => ({ revalidatePath: mock.revalidate }))

import { createPatient } from '@/app/(app)/nutricionista/pacientes/actions'
import { confirmIntakeUpload, requestIntakeUpload, submitAnamnese } from '@/app/(app)/anamnese/actions'

const patientId = '11111111-1111-4111-8111-111111111111'
const otherId = '22222222-2222-4222-8222-222222222222'
const complete = {
  name: 'Ana Silva', email: 'ana@example.com', birthDate: '1990-05-01', profession: 'Professora',
  currentWeight: 70, usualWeight: 68, height: 165, goal: 'Melhorar composição corporal',
  alcohol: 'Não consumo', smoking: 'Não fumo', sleepHours: 8, bedtime: '22:00', wakeTime: '06:00',
  preferredActivity: 'Caminhada', hunger: 5, sweets: 'Uma vez por semana', foodRoutine: 'Café, almoço e jantar',
}

beforeEach(() => {
  vi.resetAllMocks()
  mock.admin.mockReturnValue({ rpc: mock.rpc, auth: { admin: { createUser: mock.createUser, deleteUser: mock.deleteUser } }, storage: { from: () => ({ createSignedUploadUrl: mock.signedUpload, download: mock.download }) }, from: mock.from })
  mock.intake.mockResolvedValue({ patient: { id: patientId }, supabase: { from: mock.from } })
  mock.clinical.mockResolvedValue({ user: { id: 'owner' } })
})

describe('clinical action authorization and validation', () => {
  it('does not provision an account when authorization fails', async () => {
    mock.clinical.mockRejectedValue(new Error('Forbidden'))
    await expect(createPatient({})).rejects.toThrow('Forbidden')
    expect(mock.admin).not.toHaveBeenCalled()
  })

  it('rolls back only the just-created Auth account when transactional onboarding fails', async () => {
    mock.createUser.mockResolvedValue({ data: { user: { id: patientId } }, error: null })
    mock.rpc.mockResolvedValue({ data: null, error: { message: 'Database unavailable' } })
    await expect(createPatient({ name: 'Ana Silva', email: 'ana@example.com', whatsapp: '(85) 99999-9999', start: '2026-01-31', months: 1 })).rejects.toThrow('Não foi possível salvar')
    expect(mock.createUser).toHaveBeenCalledWith(expect.objectContaining({ password: 'teaminvictus', app_metadata: { role: 'patient' } }))
    expect(mock.deleteUser).toHaveBeenCalledExactlyOnceWith(patientId)
  })

  it('issues upload tokens only under the authenticated patient namespace', async () => {
    mock.signedUpload.mockImplementation(async path => ({ data: { path, token: 'upload-token' }, error: null }))
    const upload = await requestIntakeUpload({ kind: 'exam', mime: 'application/pdf', size: 100, patientId: otherId })
    expect(upload.path).toMatch(new RegExp(`^${patientId}/anamnese/exam-[a-f0-9-]+\\.pdf$`))
    expect(mock.signedUpload).toHaveBeenCalledWith(upload.path)
  })

  it('rejects non-PDF exams before requesting a token', async () => {
    await expect(requestIntakeUpload({ kind: 'exam', mime: 'image/jpeg', size: 100 })).rejects.toThrow('Use PDF')
    expect(mock.signedUpload).not.toHaveBeenCalled()
  })

  it('rejects another patient file before downloading it', async () => {
    await expect(confirmIntakeUpload({ kind: 'front', path: `${otherId}/anamnese/front-test.jpg` })).rejects.toThrow('Arquivo inválido')
    expect(mock.download).not.toHaveBeenCalled()
  })

  it('rejects a forged PDF signature before registering its media', async () => {
    mock.download.mockResolvedValue({ data: new Blob(['<script>bad</script>'], { type: 'application/pdf' }), error: null })
    await expect(confirmIntakeUpload({ kind: 'exam', path: `${patientId}/anamnese/exam-test.pdf` })).rejects.toThrow('conteúdo do arquivo')
    expect(mock.from).not.toHaveBeenCalled()
  })

  it('rejects incomplete intake without calling the completion RPC', async () => {
    await expect(submitAnamnese({ name: 'Ana' })).rejects.toThrow('campos obrigatórios')
    expect(mock.rpc).not.toHaveBeenCalled()
  })

  it('refuses a valid-looking media path that belongs to another patient', async () => {
    mock.from.mockReturnValue({ select: () => ({ eq: async () => ({ data: [{ path: `${otherId}/anamnese/front.jpg`, kind: 'front' }], error: null }) }) })
    await expect(submitAnamnese({ ...complete, photos: [{ path: `${otherId}/anamnese/front.jpg`, mime: 'image/jpeg', view: 'front' }] })).rejects.toThrow('arquivos')
    expect(mock.rpc).not.toHaveBeenCalled()
  })

  it('submits validated answers using the authenticated patient identity', async () => {
    mock.rpc.mockResolvedValue({ error: null })
    await submitAnamnese({ ...complete, patientId: otherId })
    expect(mock.rpc).toHaveBeenCalledWith('complete_anamnese', { p_patient_id: patientId, p_data: expect.objectContaining({ name: 'Ana Silva', photos: [] }) })
  })
})
