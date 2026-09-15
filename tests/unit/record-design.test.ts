import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'

vi.mock('@/lib/auth/clinical', () => ({ requireClinicalUser: vi.fn() }))
import { requireClinicalUser } from '@/lib/auth/clinical'
import PatientRecordPage from '@/app/(app)/nutricionista/pacientes/[id]/page'

it('keeps patient identity, plan and goal in a named header with navigation to the clinical sections', async () => {
  const rows: Record<string, unknown> = {
    patients: { id: '11111111-1111-1111-1111-111111111111', full_name: 'Ana Paciente', email: 'ana@example.test', whatsapp: '85999999999' },
    anamneses: { completed_at: '2026-09-01', data: { goal: 'Melhorar minha rotina' } },
    plans: [{ id: 'plan', start_date: '2026-01-01', end_date: '2027-01-01', duration_months: 12 }],
    anamnese_media: [], feedback_media: [], feedbacks: [],
  }
  // Only the remote data boundary is stubbed; the complete page and all child views render.
  const supabase = { from: (table: string) => {
    const result = { data: rows[table], error: null }
    const query = { select: () => query, eq: () => query, neq: () => query, order: () => query, range: () => Promise.resolve(result), maybeSingle: () => Promise.resolve(result), then: (resolve: (value: typeof result) => unknown) => Promise.resolve(result).then(resolve) }
    return query
  } }
  vi.mocked(requireClinicalUser).mockResolvedValue({ user: { id: 'owner' }, supabase } as unknown as Awaited<ReturnType<typeof requireClinicalUser>>)
  const html = renderToStaticMarkup(await PatientRecordPage({ params: Promise.resolve({ id: '11111111-1111-1111-1111-111111111111' }) }))
  const header = html.match(/<header[^>]*aria-label="Contexto do paciente"[^>]*>([\s\S]*?)<\/header>/)?.[1]
  expect(header).toBeDefined()
  expect(header).toContain('Ana Paciente')
  expect(header).toContain('Melhorar minha rotina')
  expect(header).toContain('01/01/2027')
  expect(html).toMatch(/<nav[^>]*aria-label="Seções do prontuário"/)
  for (const id of ['evolucao', 'registros', 'fotos']) {
    expect(html).toContain(`href="#${id}"`)
    expect(html).toContain(`id="${id}"`)
  }
})
