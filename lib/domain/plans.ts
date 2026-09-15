const DAY = 86_400_000

export function calendarDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Informe uma data válida.')
  const date = new Date(`${value}T12:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw new Error('Informe uma data válida.')
  return date
}

export function fortalezaDate(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)!.value).join('-')
}

/** Dates are inclusive; a plan expires on the day after end_date in Fortaleza. */
export function calculatePlanEnd(start: string, months: number): string {
  const date = calendarDate(start)
  if (!Number.isInteger(months) || months < 1 || months > 120) throw new Error('A duração deve ser de 1 a 120 meses.')
  const day = date.getUTCDate()
  date.setUTCDate(1)
  date.setUTCMonth(date.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate()
  date.setUTCDate(Math.min(day, lastDay))
  return date.toISOString().slice(0, 10)
}

export function planStatus(end: string, today = fortalezaDate()) {
  const daysRemaining = Math.round((calendarDate(end).getTime() - calendarDate(today).getTime()) / DAY)
  return { daysRemaining, status: daysRemaining < 0 ? 'expired' : daysRemaining <= 7 ? 'expiring' : 'active' } as const
}
