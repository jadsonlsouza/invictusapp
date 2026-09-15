import { z } from 'zod'
import { calendarDate, fortalezaDate } from '@/lib/domain/plans'

export const MAX_FILE_SIZE = 10 * 1024 * 1024
export const mediaKind = z.enum(['exam', 'front', 'side', 'back'])
export type MediaKind = z.infer<typeof mediaKind>
const imageMime = z.enum(['image/jpeg', 'image/png', 'image/webp'])
export const mediaPath = z.string().regex(/^[0-9a-f-]{36}\/anamnese\/[a-zA-Z0-9_.-]+$/, 'Arquivo inválido.')
export const uploadSchema = z.object({ kind: mediaKind, mime: z.string(), size: z.number().int().positive().max(MAX_FILE_SIZE) }).superRefine((file, ctx) => {
  if (file.kind === 'exam' ? file.mime !== 'application/pdf' : !imageMime.safeParse(file.mime).success) {
    ctx.addIssue({ code: 'custom', path: ['mime'], message: file.kind === 'exam' ? 'O exame deve ser um PDF.' : 'Use uma foto JPEG, PNG ou WebP.' })
  }
})
const tags = z.array(z.string().trim().min(1).max(200)).max(30).default([])
const optionalText = z.string().trim().max(5000).default('')
const photoSchema = z.object({ path: mediaPath, mime: imageMime, view: z.enum(['front', 'side', 'back']) })
const date = z.string().refine(value => { try { calendarDate(value); return true } catch { return false } }, 'Informe uma data válida.')
const shape = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(200), email: z.email('Informe um e-mail válido.'),
  birthDate: date.refine(value => value <= fortalezaDate(), 'Nascimento deve ser hoje ou no passado.'),
  profession: z.string().trim().min(1, 'Informe sua profissão.').max(200),
  currentWeight: z.number().min(20).max(400), usualWeight: z.number().min(20).max(400), height: z.number().min(80).max(250),
  goal: z.string().trim().min(3, 'Descreva seu objetivo.').max(2000),
  hasDisease: z.boolean().default(false), diseases: tags,
  hasSurgery: z.boolean().default(false), surgeries: optionalText,
  hasFamilyHistory: z.boolean().default(false), familyHistory: optionalText,
  takesMedication: z.boolean().default(false), medications: tags,
  recentExam: z.boolean().default(false), examPath: mediaPath.optional(), examMime: z.literal('application/pdf').optional(),
  alcohol: z.string().trim().min(1).max(1000), smoking: z.string().trim().min(1).max(1000),
  sleepHours: z.number().min(0).max(24), bedtime: z.iso.time({ precision: -1 }), wakeTime: z.iso.time({ precision: -1 }),
  exercises: z.boolean().default(false), activity: optionalText, frequency: z.number().int().min(0).max(7).optional(), duration: z.number().min(0).max(600).optional(),
  preferredActivity: z.string().trim().min(1).max(1000),
  hasAllergy: z.boolean().default(false), allergies: tags, foodPreferences: optionalText,
  hasRestriction: z.boolean().default(false), restrictions: optionalText,
  hunger: z.number().min(0).max(10), sweets: z.string().trim().min(1).max(1000), foodRoutine: z.string().trim().min(3).max(5000),
  takesSupplement: z.boolean().default(false), supplements: tags, photos: z.array(photoSchema).max(3, 'Envie no máximo três fotos.').default([]),
})

function validateConditions(data: Partial<z.infer<typeof shape>>, ctx: z.RefinementCtx) {
  const require = (enabled: boolean, valid: boolean, path: string) => {
    if (enabled && !valid) ctx.addIssue({ code: 'custom', path: [path], message: 'Preencha este campo para continuar.' })
  }
  require(!!data.hasDisease, (data.diseases?.length ?? 0) > 0, 'diseases')
  require(!!data.hasSurgery, !!data.surgeries, 'surgeries')
  require(!!data.hasFamilyHistory, !!data.familyHistory, 'familyHistory')
  require(!!data.takesMedication, (data.medications?.length ?? 0) > 0, 'medications')
  require(!!data.hasAllergy, (data.allergies?.length ?? 0) > 0, 'allergies')
  require(!!data.hasRestriction, !!data.restrictions, 'restrictions')
  require(!!data.takesSupplement, (data.supplements?.length ?? 0) > 0, 'supplements')
  require(!!data.exercises, !!data.activity && (data.frequency ?? 0) > 0 && (data.duration ?? 0) > 0, 'activity')
  require(!!data.examPath, !!data.recentExam && data.examMime === 'application/pdf', 'examPath')
  const photos = data.photos ?? []
  require(true, new Set(photos.map(photo => photo.view)).size === photos.length, 'photos')
}

function removeInactiveActivity(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) return input
  const data = input as Record<string, unknown>
  if (data.exercises !== false && data.exercises !== undefined) return input
  return { ...data, activity: '', frequency: undefined, duration: undefined }
}

export const anamneseSchema = z.preprocess(removeInactiveActivity, shape.superRefine(validateConditions))

const stepFields: (keyof z.infer<typeof shape>)[][] = [
  [], ['name', 'email', 'birthDate', 'profession'], ['currentWeight', 'usualWeight', 'height', 'goal'],
  ['hasDisease', 'diseases', 'hasSurgery', 'surgeries', 'hasFamilyHistory', 'familyHistory'],
  ['takesMedication', 'medications', 'recentExam', 'examPath', 'examMime'],
  ['alcohol', 'smoking', 'sleepHours', 'bedtime', 'wakeTime'],
  ['exercises', 'activity', 'frequency', 'duration', 'preferredActivity'],
  ['hasAllergy', 'allergies', 'foodPreferences', 'hasRestriction', 'restrictions'],
  ['hunger', 'sweets', 'foodRoutine'], ['takesSupplement', 'supplements', 'photos'],
]

// Only parse this step: invalid or missing future answers must not suppress its conditional checks.
export function validateAnamneseStep(input: unknown, step: number) {
  if (!Number.isInteger(step) || step < 1 || step > 10) throw new Error('Etapa inválida.')
  const mask = Object.fromEntries(stepFields[step - 1].map(field => [field, true])) as Partial<Record<keyof z.infer<typeof shape>, true>>
  return z.preprocess(removeInactiveActivity, shape.pick(mask).superRefine(validateConditions)).safeParse(input)
}

// Drafts can contain incomplete values; final submission always uses anamneseSchema.
export const draftSchema = z.preprocess(removeInactiveActivity, shape.partial().extend({
  name: z.string().max(200).optional(), email: z.string().max(320).optional(), birthDate: z.string().max(10).optional(),
  profession: z.string().max(200).optional(), goal: z.string().max(2000).optional(),
  alcohol: z.string().max(1000).optional(), smoking: z.string().max(1000).optional(),
  preferredActivity: z.string().max(1000).optional(), sweets: z.string().max(1000).optional(), foodRoutine: z.string().max(5000).optional(),
  currentWeight: z.number().optional(), usualWeight: z.number().optional(), height: z.number().optional(), sleepHours: z.number().optional(),
  frequency: z.number().optional(), duration: z.number().optional(), hunger: z.number().optional(),
  bedtime: z.string().max(5).optional(), wakeTime: z.string().max(5).optional(),
}))
export type AnamneseData = z.infer<typeof anamneseSchema>
export type AnamneseDraft = z.infer<typeof draftSchema>
