'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function SignUpPage() {
  const [message, setMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function signUp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage(null)
    const form = new FormData(event.currentTarget)
    const fullName = String(form.get('fullName') || '').trim()
    const email = String(form.get('email') || '').trim().toLowerCase()
    const whatsapp = String(form.get('whatsapp') || '').replace(/\D/g, '')
    const goal = String(form.get('goal') || '').trim()
    const password = String(form.get('password') || '')

    if (fullName.length < 2 || whatsapp.length < 10 || password.length < 6) {
      setMessage('Preencha nome, WhatsApp com DDD e uma senha de pelo menos 6 caracteres.')
      return
    }

    setLoading(true)
    try {
      const { registerPatientAction } = await import('./actions')
      const result = await registerPatientAction({
        fullName,
        email,
        whatsapp,
        goal,
        password,
      })

      if (!result.success) {
        setMessage(result.error || 'Não foi possível concluir o cadastro agora. Tente novamente mais tarde.')
        setLoading(false)
        return
      }

      // Directly sign in since email confirmation is no longer required
      const supabase = createClient()
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError || !data.session) {
        router.replace('/login')
        return
      }

      router.replace('/paciente')
      router.refresh()
    } catch {
      setMessage('Não foi possível concluir o cadastro agora. Tente novamente mais tarde.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card signup-card" aria-labelledby="signup-title">
        <img className="brand-wordmark" src="/brand/invictus-dark.png" alt="Invictus Igor Menezes" />
        <p className="auth-kicker">COMECE SUA JORNADA</p>
        <h1 id="signup-title">Criar acesso</h1>
        <p className="auth-copy">Defina suas metas e acompanhe seus hábitos. O acompanhamento clínico será liberado após a aprovação da Consultoria Invictus.</p>
        <form onSubmit={signUp} className="auth-form">
          <label htmlFor="fullName">Nome completo</label>
          <input id="fullName" name="fullName" autoComplete="name" minLength={2} maxLength={200} required />
          <label htmlFor="email">E-mail</label>
          <input id="email" name="email" type="email" autoComplete="email" required />
          <label htmlFor="whatsapp">WhatsApp com DDD</label>
          <input id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" minLength={10} maxLength={20} required />
          <label htmlFor="goal">Seu objetivo agora</label>
          <textarea id="goal" name="goal" rows={3} maxLength={1000} placeholder="Ex.: criar uma rotina mais consistente" />
          <label htmlFor="password">Senha</label>
          <input id="password" name="password" type="password" autoComplete="new-password" minLength={6} required />
          <button type="submit" disabled={loading}>{loading ? 'Criando acesso...' : 'Solicitar acesso'}</button>
        </form>
        {message && <p role="status" className="auth-message">{message}</p>}
        <p className="auth-switch">Já tem acesso? <Link href="/login">Entrar</Link></p>
      </section>
    </main>
  )
}
