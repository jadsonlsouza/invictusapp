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

export function reviewStateFor(task: { id: string; status: string } | undefined, feedbackRevision: string | undefined) {
  if (!feedbackRevision && (!task || task.status === 'pendente')) {
    return { status: 'pendente' as const, taskId: undefined, stale: false }
  }
  // Separate reads may straddle a replacement. Never pair one submission's
  // answers with another submission's completion state or task identity.
  if ((task || feedbackRevision) && (!feedbackRevision || task?.id !== feedbackRevision)) {
    return { status: 'recebido' as const, taskId: undefined, stale: true }
  }
  return { status: (task?.status ?? 'pendente') as 'pendente' | 'recebido' | 'concluído', taskId: task?.id, stale: false }
}
