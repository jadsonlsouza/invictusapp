'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { destinationFor, type Profile } from '@/lib/auth/destination'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    setLoading(true)

    try {
      const form = new FormData(event.currentTarget)
      const email = String(form.get('email') || '').trim()
      const password = String(form.get('password') || '')
      const supabase = createClient()
      let { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error && error.message?.toLowerCase().includes('email not confirmed')) {
        const { autoConfirmEmailAction } = await import('./actions')
        const confirmed = await autoConfirmEmailAction(email)
        if (confirmed) {
          const retry = await supabase.auth.signInWithPassword({
            email,
            password,
          })
          data = retry.data
          error = retry.error
        }
      }

      if (error || !data.user) {
        setMessage('Não foi possível entrar. Verifique seus dados.')
        setLoading(false)
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, anamnese_completed_at')
        .eq('id', data.user.id)
        .maybeSingle()
      const role = (profile?.role ?? data.user.app_metadata?.role) as 'patient' | 'nutritionist' | undefined
      const destination = destinationFor(role ? {
        role,
        anamneseCompletedAt: profile?.anamnese_completed_at ?? null,
      } as Profile : null)

      router.replace(destination)
      router.refresh()
    } catch {
      setMessage('Erro inesperado ao tentar entrar. Tente novamente.')
      setLoading(false)
    }
  }

  async function signInWithGoogle() {
    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) setMessage('Não foi possível iniciar o login com Google.')
  }

  return (
    <main className="auth-shell">
      <section className="auth-card" aria-labelledby="login-title">
        <img className="brand-wordmark" src="/brand/invictus-dark.png" alt="Invictus Igor Menezes" />
        <h1 id="login-title">Entrar</h1>
        <form onSubmit={signIn} className="auth-form">
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="password">Senha</label>
          <input id="password" name="password" type="password" autoComplete="current-password" required />
          <button type="submit" disabled={loading}>{loading ? 'Entrando...' : 'Entrar'}</button>
        </form>
        <p className="auth-switch">Ainda não tem acesso? <Link href="/cadastro">Criar acesso</Link></p>
        {message && <p role="status">{message}</p>}
      </section>
    </main>
  )
}
