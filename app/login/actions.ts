'use server'

import { createAdminClient } from '@/lib/supabase/admin'

export async function autoConfirmEmailAction(email: string): Promise<boolean> {
  try {
    const cleanEmail = String(email || '').trim().toLowerCase()
    if (!cleanEmail) return false

    const admin = createAdminClient()

    // 1. Try via RPC if available
    try {
      const { data, error } = await admin.rpc('auto_confirm_user_email', { p_email: cleanEmail })
      if (!error && data) return true
    } catch {
      // Fall through to admin API
    }

    // 2. Fallback via admin listUsers and updateUserById
    const { data: { users }, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 50 })
    if (error || !users) return false

    const targetUser = users.find((u) => u.email?.toLowerCase() === cleanEmail)
    if (targetUser) {
      const { error: updateError } = await admin.auth.admin.updateUserById(targetUser.id, {
        email_confirm: true,
      })
      return !updateError
    }

    return false
  } catch {
    return false
  }
}
