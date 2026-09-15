import { z } from 'zod'

const optionalText = z.string().trim().max(5000).default('')
const score = z.number().int().min(0).max(10)
export const feedbackMediaKind = z.enum(['front', 'side', 'back', 'diary'])
export const feedbackMime = z.enum(['image/jpeg', 'image/png', 'image/webp'])
export const feedbackPath = z.string().max(300).regex(/^[a-f0-9-]{36}\/feedback\/\d{4}-W\d{2}\/(front|side|back|diary)-[a-zA-Z0-9-]+\.(jpg|png|webp)$/)
export const feedbackUploadSchema = z.object({ kind: feedbackMediaKind, mime: feedbackMime, size: z.number().int().min(1).max(10 * 1024 * 1024) })
export const feedbackMediaSchema = z.object({ kind: feedbackMediaKind, mime: feedbackMime, path: feedbackPath })

const shape = z.object({
  fastingWeight: z.number().min(20).max(400),
  adherence: z.number().int().min(0).max(100), adherenceReason: optionalText,
  sleepHours: z.number().min(0).max(24), sleepQuality: score,
  appetite: score, mostHungryMeal: z.string().trim().min(1).max(500), leastHungryMeal: z.string().trim().min(1).max(500),
  waterLiters: z.number().min(0).max(10).multipleOf(0.5), bowelFrequency: z.string().trim().min(1).max(1000),
  trainingPerformance: score, cardioDays: z.number().int().min(0).max(7), cardioMinutes: z.number().int().min(0).max(600).optional(),
  newMedication: z.boolean(), medicationDetails: optionalText,
  needsAdjustment: z.boolean(), adjustmentDetails: optionalText, notes: optionalText,
  media: z.array(feedbackMediaSchema).max(4).default([]),
})

function conditions(data: Partial<z.infer<typeof shape>>, ctx: z.RefinementCtx) {
  const require = (enabled: boolean, valid: boolean, field: string, message: string) => {
    if (enabled && !valid) ctx.addIssue({ code: 'custom', path: [field], message })
  }
  require(data.adherence !== undefined && data.adherence < 100, !!data.adherenceReason, 'adherenceReason', 'Conte o motivo da adesão abaixo de 100%.')
  require(!!data.newMedication, !!data.medicationDetails, 'medicationDetails', 'Informe a nova medicação.')
  require(!!data.needsAdjustment, !!data.adjustmentDetails, 'adjustmentDetails', 'Conte qual ajuste você precisa.')
  require((data.cardioDays ?? 0) > 0, (data.cardioMinutes ?? 0) > 0, 'cardioMinutes', 'Informe os minutos por sessão de cardio.')
  const media = data.media ?? []
  require(true, new Set(media.map(file => file.kind)).size === media.length, 'media', 'Use uma imagem para cada posição.')
}

function clearInactive(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return input
  const data = input as Record<string, unknown>
  return { ...data,
    ...(data.cardioDays === 0 ? { cardioMinutes: 0 } : {}),
    ...(data.newMedication === false ? { medicationDetails: '' } : {}),
    ...(data.needsAdjustment === false ? { adjustmentDetails: '' } : {}),
    ...(data.adherence === 100 ? { adherenceReason: '' } : {}),
  }
}

export const feedbackSchema = z.preprocess(clearInactive, shape.superRefine(conditions))
const stepFields: (keyof z.infer<typeof shape>)[][] = [
  ['fastingWeight'], ['adherence', 'adherenceReason'], ['sleepHours', 'sleepQuality'],
  ['appetite', 'mostHungryMeal', 'leastHungryMeal'], ['waterLiters', 'bowelFrequency'],
  ['trainingPerformance', 'cardioDays', 'cardioMinutes'],
  ['newMedication', 'medicationDetails', 'needsAdjustment', 'adjustmentDetails', 'notes'], ['media'],
]
export function validateFeedbackStep(input: unknown, step: number) {
  if (!Number.isInteger(step) || step < 1 || step > 8) throw new Error('Etapa inválida.')
  const mask = Object.fromEntries(stepFields[step - 1].map(field => [field, true])) as Partial<Record<keyof z.infer<typeof shape>, true>>
  return z.preprocess(clearInactive, shape.pick(mask).superRefine(conditions)).safeParse(input)
}
export type FeedbackData = z.infer<typeof feedbackSchema>
export type FeedbackMedia = z.infer<typeof feedbackMediaSchema>
export type FeedbackMediaKind = z.infer<typeof feedbackMediaKind>
