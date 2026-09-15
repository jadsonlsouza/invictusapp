import { describe, expect, it } from 'vitest'
import { feedbackSchema, validateFeedbackStep } from '@/lib/feedback/schema'

export const validFeedback = {
  fastingWeight: 75.5, adherence: 100, sleepHours: 8, sleepQuality: 8,
  appetite: 5, mostHungryMeal: 'Almoço', leastHungryMeal: 'Café da manhã',
  waterLiters: 2.5, bowelFrequency: 'Uma vez ao dia', trainingPerformance: 8,
  cardioDays: 3, cardioMinutes: 30, newMedication: false, needsAdjustment: false,
}

describe('feedback validation', () => {
  it('requires a reason below full adherence including step validation', () => {
    expect(feedbackSchema.safeParse({ ...validFeedback, adherence: 90, adherenceReason: '' }).success).toBe(false)
    expect(validateFeedbackStep({ adherence: 90 }, 2).success).toBe(false)
    expect(validateFeedbackStep({ adherence: 90, adherenceReason: 'Viagem' }, 2).success).toBe(true)
  })
  it('accepts a complete questionnaire with optional photos', () => {
    expect(feedbackSchema.parse(validFeedback).media).toEqual([])
  })
  it.each([0, 0.5, 1, 2.5, 10])('accepts water increment %s', waterLiters => {
    expect(feedbackSchema.safeParse({ ...validFeedback, waterLiters }).success).toBe(true)
  })
  it.each([-0.5, 2.3, 10.5])('rejects invalid water value %s', waterLiters => {
    expect(feedbackSchema.safeParse({ ...validFeedback, waterLiters }).success).toBe(false)
  })
  it('requires details for new medication and requested adjustments', () => {
    expect(validateFeedbackStep({ newMedication: true, needsAdjustment: false }, 7).success).toBe(false)
    expect(validateFeedbackStep({ newMedication: false, needsAdjustment: true }, 7).success).toBe(false)
  })
  it('does not require cardio minutes when no cardio was performed', () => {
    expect(validateFeedbackStep({ trainingPerformance: 6, cardioDays: 0 }, 6).success).toBe(true)
    expect(validateFeedbackStep({ trainingPerformance: 6, cardioDays: 3 }, 6).success).toBe(false)
  })
})
