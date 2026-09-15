import { describe, expect, it } from 'vitest'
import { cycleKeyFor, whatsappUrl } from '@/lib/domain/feedback-cycle'

describe('weekly feedback cycle', () => {
  it.each([
    ['2026-09-14T12:00:00-03:00', '2026-W38'],
    ['2026-09-15T12:00:00-03:00', '2026-W38'],
    ['2026-09-21T02:59:59Z', '2026-W38'],
    ['2026-09-21T03:00:00Z', '2026-W39'],
    ['2027-01-01T12:00:00-03:00', '2026-W53'],
    ['2027-01-04T12:00:00-03:00', '2027-W01'],
  ])('assigns %s to %s in Fortaleza', (date, expected) => {
    expect(cycleKeyFor(new Date(date), 'America/Fortaleza')).toBe(expected)
  })
  it('builds a direct WhatsApp link with digits and encoded text', () => {
    expect(whatsappUrl('+55 (85) 99999-9999', 'Olá, Ana & João!')).toBe('https://wa.me/5585999999999?text=Ol%C3%A1%2C%20Ana%20%26%20Jo%C3%A3o!')
    expect(whatsappUrl('(85) 99999-9999', 'Oi')).toBe('https://wa.me/5585999999999?text=Oi')
  })
})
