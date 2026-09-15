/** ISO weeks use the patient's calendar day, never the host's UTC day. */
export function cycleKeyFor(date: Date, timezone = 'America/Fortaleza'): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const value = (type: string) => Number(parts.find(part => part.type === type)!.value)
  const local = new Date(Date.UTC(value('year'), value('month') - 1, value('day')))
  local.setUTCDate(local.getUTCDate() + 4 - (local.getUTCDay() || 7))
  const year = local.getUTCFullYear()
  const week = Math.ceil(((local.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7)
  return `${year}-W${String(week).padStart(2, '0')}`
}

export function whatsappUrl(phone: string, message: string): string {
  let digits = phone.replace(/\D/g, '')
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}
