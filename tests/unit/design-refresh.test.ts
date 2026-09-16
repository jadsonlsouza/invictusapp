import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { MetricInsights } from '@/components/insights/metric-insights'
import { MetricChart } from '@/components/insights/metric-chart'
import { PatientNav } from '@/components/diario/patient-nav'

vi.mock('next/navigation', () => ({ usePathname: () => '/paciente' }))

vi.mock('@/app/(app)/paciente/feedback/actions', () => ({ submitFeedbackAction: vi.fn() }))
vi.mock('@/app/(app)/anamnese/actions', () => ({ confirmIntakeUpload: vi.fn(), requestIntakeUpload: vi.fn() }))
import { FeedbackWizard } from '@/components/feedback/wizard'
import { FeedbackUpload } from '@/components/feedback/upload'
import { PrivateUpload } from '@/components/media/private-upload'

const feedbacks = [
  { submitted_at: '2026-09-01T12:00:00Z', data: { fastingWeight: 80, adherence: 80, waterLiters: 2 } },
  { submitted_at: '2026-09-08T12:00:00Z', data: { fastingWeight: 79, adherence: 100, waterLiters: 2.5, needsAdjustment: true, adjustmentDetails: 'Trocar o lanche', newMedication: false, medicationDetails: 'Texto antigo' } },
]

describe('accessible clinical overview', () => {
  it('gives plotted observations readable tooltip titles', () => {
    const html = renderToStaticMarkup(createElement(MetricChart, { series: { key: 'fastingWeight', label: 'Peso em jejum', unit: 'kg', points: [{ date: '2026-09-08', value: 79 }, { date: '2026-09-15', value: 78 }] } }))
    expect(html).toContain('<title>08/09/2026: 79 kg</title>')
  })
  it('exposes the latest weight and water, average adherence and feedback count together as a named summary', () => {
    const html = renderToStaticMarkup(createElement(MetricInsights, { feedbacks, today: '2026-09-15', initialWeight: 82 }))
    const summary = html.match(/<section[^>]*aria-label="Resumo do período"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    expect(summary).toBeDefined()
    expect(summary).toContain('79 kg')
    expect(summary).toContain('90%')
    expect(summary).toContain('2,5 L/dia')
    expect(summary).toMatch(/<dd[^>]*>2<\/dd>/)
  })

  it('surfaces only active flags from the latest feedback as attention items', () => {
    const html = renderToStaticMarkup(createElement(MetricInsights, { feedbacks, today: '2026-09-15', initialWeight: 82 }))
    const attention = html.match(/<aside[^>]*aria-label="Atenção no último feedback"[^>]*>([\s\S]*?)<\/aside>/)?.[1]
    expect(attention).toBeDefined()
    expect(attention).toContain('Trocar o lanche')
    expect(attention).not.toContain('Texto antigo')
    expect(attention).toContain('08/09/2026')
  })

  it('keeps missing measurements distinct from zero in the summary', () => {
    const html = renderToStaticMarkup(createElement(MetricInsights, { feedbacks: [], today: '2026-09-15', initialWeight: undefined }))
    const summary = html.match(/<section[^>]*aria-label="Resumo do período"[^>]*>([\s\S]*?)<\/section>/)?.[1]
    expect(summary).toBeDefined()
    expect(summary?.match(/Sem registro/g)).toHaveLength(3)
    expect(summary).not.toContain('0 kg')
  })
})

describe('focused feedback steps', () => {
  it('starts with zero completed steps and names the current stage for assistive technology', () => {
    const html = renderToStaticMarkup(createElement(FeedbackWizard, { cycleKey: '2026-W38' }))
    expect(html).toMatch(/<progress[^>]*value="0"[^>]*max="8"/)
    expect(html).toMatch(/<ol[^>]*aria-label="Etapas do feedback"/)
    expect(html).toMatch(/<li[^>]*aria-current="step"[^>]*>[\s\S]*?Peso em jejum/)
    expect(html).toMatch(/<fieldset[^>]*aria-labelledby="feedback-step-title"/)
    expect(html).toContain('0 de 8 etapas concluídas')
    expect(html).toContain('Próxima etapa: Adesão ao plano')
    expect(html).toContain('aria-label="Diminuir Peso em jejum (kg)"')
    expect(html).toContain('aria-label="Aumentar Peso em jejum (kg)"')
  })
})

describe('patient mobile navigation', () => {
  it('keeps the weekly feedback shortcut in the bottom navigation', () => {
    const html = renderToStaticMarkup(createElement(PatientNav, {
      patientName: 'Ana Silva',
      levelInfo: { level: 2, currentLevelXp: 20, nextLevelXpRequirement: 100, progressPercent: 20, totalXp: 120 },
      streak: 0,
      hasGoals: true,
    }))
    const mobileNav = html.match(/<nav[^>]*md:hidden[^>]*>([\s\S]*?)<\/nav>/)?.[1]
    expect(mobileNav).toContain('href="/paciente/feedback"')
    expect(mobileNav).toContain('Feedback Semanal')
  })
})

describe('upload card containment', () => {
  it('keeps feedback upload labels and file input within the card width', () => {
    const html = renderToStaticMarkup(createElement(FeedbackUpload, {
      kind: 'diary',
      onUploaded: vi.fn(),
      onPending: vi.fn(),
    }))
    expect(html).toMatch(/class="[^"]*upload-card[^"]*overflow-hidden/)
    expect(html).toMatch(/<input[^>]*class="[^"]*w-full[^"]*max-w-full[^>]*type="file"/)
  })

  it('keeps intake upload labels and file input within the card width', () => {
    const html = renderToStaticMarkup(createElement(PrivateUpload, {
      kind: 'front',
      onUploaded: async () => undefined,
      onPending: vi.fn(),
    }))
    expect(html).toMatch(/class="[^"]*upload-card[^"]*overflow-hidden/)
    expect(html).toMatch(/<input[^>]*class="[^"]*w-full[^"]*max-w-full[^>]*type="file"/)
  })
})
