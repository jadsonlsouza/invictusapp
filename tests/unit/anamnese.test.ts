import { describe, expect, it } from 'vitest'
import { anamneseSchema, draftSchema, uploadSchema, validateAnamneseStep } from '@/lib/anamnese/schema'
import { matchesFileSignature } from '@/lib/anamnese/media'

const complete = {
  name: 'Ana Silva', email: 'ana@example.com', birthDate: '1990-05-01', profession: 'Professora',
  currentWeight: 70, usualWeight: 68, height: 165, goal: 'Melhorar composição corporal',
  alcohol: 'Não consumo', smoking: 'Não fumo', sleepHours: 8, bedtime: '22:00', wakeTime: '06:00',
  preferredActivity: 'Caminhada', hunger: 5, sweets: 'Uma vez por semana', foodRoutine: 'Café, almoço e jantar',
}
describe('intake validation', () => {
  it('accepts a complete intake with optional branches disabled and no media', () => {
    expect(anamneseSchema.safeParse(complete).success).toBe(true)
  })
  it.each([
    { hasDisease: true, diseases: [] }, { hasSurgery: true, surgeries: '' },
    { hasFamilyHistory: true, familyHistory: '' }, { takesMedication: true, medications: [] },
    { hasAllergy: true, allergies: [] }, { hasRestriction: true, restrictions: '' },
    { takesSupplement: true, supplements: [] }, { exercises: true, activity: '', frequency: 0, duration: 0 },
  ])('requires only activated conditional details: %j', (fields) => {
    expect(anamneseSchema.safeParse({ ...complete, ...fields }).success).toBe(false)
  })
  it('accepts an affirmative disease branch with tags', () => {
    expect(anamneseSchema.safeParse({ ...complete, hasDisease: true, diseases: ['Hipertensão'] }).success).toBe(true)
  })
  it('reports an empty disease branch before future wizard steps are filled', () => {
    const checked = validateAnamneseStep({ hasDisease: true, diseases: [], sleepHours: 'invalid future answer' }, 4)
    expect(checked.success ? [] : checked.error.issues.map(issue => issue.path[0])).toContain('diseases')
  })
  it('checks required current fields while allowing unanswered future steps', () => {
    expect(validateAnamneseStep({ name: 'Ana Silva' }, 2).success).toBe(false)
    expect(validateAnamneseStep({ hasDisease: true, diseases: ['Hipertensão'] }, 4).success).toBe(true)
    expect(validateAnamneseStep({}, 1).success).toBe(true)
  })
  it.each([
    { frequency: -1, duration: -10 },
    { frequency: 8.5, duration: 601 },
    { frequency: 'invalid', duration: 'invalid' },
  ])('drops hidden activity details after the activity toggle is cleared: %j', details => {
    const active = { ...complete, exercises: true, activity: 'Corrida', ...details }
    expect(validateAnamneseStep(active, 7).success).toBe(false)
    expect(anamneseSchema.safeParse(active).success).toBe(false)
    const disabled = { ...active, exercises: false }
    for (const checked of [validateAnamneseStep(disabled, 7), anamneseSchema.safeParse(disabled), draftSchema.safeParse(disabled)]) {
      expect(checked.success).toBe(true)
      if (checked.success) {
        expect(checked.data.frequency).toBeUndefined()
        expect(checked.data.duration).toBeUndefined()
      }
    }
  })
  it('allows recent exams without an optional attachment but rejects non-PDF attachment', () => {
    expect(anamneseSchema.safeParse({ ...complete, recentExam: true }).success).toBe(true)
    expect(anamneseSchema.safeParse({ ...complete, recentExam: true, examMime: 'image/jpeg' }).success).toBe(false)
  })
  it('rejects a fourth photo, duplicate views and another patient path', () => {
    const photo = { path: '11111111-1111-4111-8111-111111111111/anamnese/front.jpg', mime: 'image/jpeg', view: 'front' }
    expect(anamneseSchema.safeParse({ ...complete, photos: [photo, photo, photo, photo] }).success).toBe(false)
    expect(anamneseSchema.safeParse({ ...complete, photos: [photo, photo] }).success).toBe(false)
    expect(anamneseSchema.safeParse({ ...complete, photos: [{ ...photo, path: '../private.jpg' }] }).success).toBe(false)
  })
  it('rejects oversized files and non-PDF exams before requesting upload', () => {
    expect(uploadSchema.safeParse({ kind: 'exam', mime: 'image/jpeg', size: 100 }).success).toBe(false)
    expect(uploadSchema.safeParse({ kind: 'front', mime: 'image/jpeg', size: 10485761 }).success).toBe(false)
    expect(uploadSchema.safeParse({ kind: 'exam', mime: 'application/pdf', size: 100 }).success).toBe(true)
  })
  it('rejects missing basic fields, future birthdays and out-of-range body measures', () => {
    expect(anamneseSchema.safeParse({}).success).toBe(false)
    expect(anamneseSchema.safeParse({ ...complete, birthDate: '2999-01-01' }).success).toBe(false)
    expect(anamneseSchema.safeParse({ ...complete, currentWeight: -1 }).success).toBe(false)
  })
  it('saves partial numeric and time entries but rejects them at final submission', () => {
    const draft = { ...complete, currentWeight: 1, bedtime: '' }
    expect(draftSchema.safeParse(draft).success).toBe(true)
    expect(anamneseSchema.safeParse(draft).success).toBe(false)
  })
  it('checks actual file signatures rather than trusting the declared content type', () => {
    expect(matchesFileSignature('application/pdf', new TextEncoder().encode('%PDF-1.4'))).toBe(true)
    expect(matchesFileSignature('application/pdf', new TextEncoder().encode('<script>'))).toBe(false)
    expect(matchesFileSignature('image/png', new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]))).toBe(true)
    expect(matchesFileSignature('image/png', new Uint8Array([137, 80, 78, 71]))).toBe(false)
    expect(matchesFileSignature('image/jpeg', new Uint8Array([255, 216, 255, 224]))).toBe(true)
    expect(matchesFileSignature('image/webp', new TextEncoder().encode('RIFF1234WEBP'))).toBe(true)
    expect(matchesFileSignature('text/html', new TextEncoder().encode('RIFF1234WEBP'))).toBe(false)
  })
})
