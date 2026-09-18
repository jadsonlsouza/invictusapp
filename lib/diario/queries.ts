import 'server-only'
import { cache } from 'react'
import { getUserGoals, getUserProgress } from './service'

// Request-scoped sharing for layouts and pages, never a global patient cache.
// Mutations keep using the uncached service functions.
export const getPatientGoals = cache(getUserGoals)
export const getPatientProgress = cache(getUserProgress)
