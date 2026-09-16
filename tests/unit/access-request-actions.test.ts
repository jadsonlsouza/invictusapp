import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({ clinical: vi.fn(), admin: vi.fn(), rpc: vi.fn() }))

vi.mock('@/lib/auth/clinical', () => ({ requireClinicalUser: mock.clinical }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: mock.admin }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { approveAccessRequest, rejectAccessRequest } from '@/app/(app)/nutricionista/solicitacoes/actions'

const requestId = '11111111-1111-4111-8111-111111111111'

describe('access request review actions', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mock.clinical.mockResolvedValue({ user: { id: 'nutritionist-id' } })
    mock.admin.mockReturnValue({ rpc: mock.rpc })
  })

  it('approves a pending request without sending plan data', async () => {
    mock.rpc.mockResolvedValue({ data: '22222222-2222-4222-8222-222222222222', error: null })

    await expect(approveAccessRequest(requestId)).resolves.toEqual({ patientId: '22222222-2222-4222-8222-222222222222' })
    expect(mock.clinical).toHaveBeenCalledWith('nutritionist')
    expect(mock.rpc).toHaveBeenCalledWith('approve_access_request', {
      p_request_id: requestId,
      p_nutritionist_id: 'nutritionist-id',
    })
  })

  it('rejects only a valid request from the signed-in nutritionist', async () => {
    mock.rpc.mockResolvedValue({ error: null })

    await expect(rejectAccessRequest(requestId)).resolves.toBeUndefined()
    expect(mock.rpc).toHaveBeenCalledWith('reject_access_request', {
      p_request_id: requestId,
      p_nutritionist_id: 'nutritionist-id',
    })
  })

  it('does not call the database for an invalid request id', async () => {
    await expect(approveAccessRequest('invalid')).rejects.toThrow('Solicitação inválida')
    expect(mock.rpc).not.toHaveBeenCalled()
  })
})
