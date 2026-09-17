import { beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  admin: vi.fn(),
  createUser: vi.fn(),
  listUsers: vi.fn(),
  updateUserById: vi.fn(),
  rpc: vi.fn(),
}))

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: mock.admin }))

import { registerPatientAction } from '@/app/cadastro/actions'
import { autoConfirmEmailAction } from '@/app/login/actions'

describe('auto confirm and registration actions', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mock.admin.mockReturnValue({
      auth: {
        admin: {
          createUser: mock.createUser,
          listUsers: mock.listUsers,
          updateUserById: mock.updateUserById,
        },
      },
      rpc: mock.rpc,
    })
  })

  describe('registerPatientAction', () => {
    it('validates minimal inputs', async () => {
      const res = await registerPatientAction({
        fullName: 'A',
        email: 'test@example.com',
        whatsapp: '123',
        goal: '',
        password: '123',
      })
      expect(res.success).toBe(false)
      expect(res.error).toContain('Preencha nome')
      expect(mock.createUser).not.toHaveBeenCalled()
    })

    it('creates user with email_confirm: true directly', async () => {
      mock.createUser.mockResolvedValue({
        data: { user: { id: 'user-123' } },
        error: null,
      })

      const res = await registerPatientAction({
        fullName: 'Carlos Paciente',
        email: 'carlos@example.com',
        whatsapp: '85999999999',
        goal: 'Constância',
        password: 'password123',
      })

      expect(res.success).toBe(true)
      expect(mock.createUser).toHaveBeenCalledWith({
        email: 'carlos@example.com',
        password: 'password123',
        email_confirm: true,
        user_metadata: {
          full_name: 'Carlos Paciente',
          whatsapp: '85999999999',
          goal: 'Constância',
          signup_origin: 'self_service',
        },
      })
    })

    it('returns friendly message if email already exists', async () => {
      mock.createUser.mockResolvedValue({
        data: { user: null },
        error: { message: 'A user with this email address has already been registered' },
      })

      const res = await registerPatientAction({
        fullName: 'Carlos Paciente',
        email: 'carlos@example.com',
        whatsapp: '85999999999',
        goal: 'Constância',
        password: 'password123',
      })

      expect(res.success).toBe(false)
      expect(res.error).toContain('já está cadastrado')
    })
  })

  describe('autoConfirmEmailAction', () => {
    it('confirms email via RPC when available', async () => {
      mock.rpc.mockResolvedValue({ data: true, error: null })

      const res = await autoConfirmEmailAction('paciente@test.com')
      expect(res).toBe(true)
      expect(mock.rpc).toHaveBeenCalledWith('auto_confirm_user_email', { p_email: 'paciente@test.com' })
    })

    it('falls back to admin listUsers and updateUserById if RPC fails', async () => {
      mock.rpc.mockRejectedValue(new Error('function not found'))
      mock.listUsers.mockResolvedValue({
        data: { users: [{ id: 'user-id-99', email: 'paciente@test.com' }] },
        error: null,
      })
      mock.updateUserById.mockResolvedValue({ data: {}, error: null })

      const res = await autoConfirmEmailAction('paciente@test.com')
      expect(res).toBe(true)
      expect(mock.updateUserById).toHaveBeenCalledWith('user-id-99', { email_confirm: true })
    })
  })
})
