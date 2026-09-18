import Link from 'next/link'
import { CheckCircle2, ArrowRight, Sparkles } from 'lucide-react'

export const metadata = {
  title: 'Obrigado por se cadastrar | Invictus',
}

export default function CadastroSucessoPage() {
  return (
    <main className="auth-shell">
      <section className="auth-card text-center" aria-labelledby="sucesso-title">
        <img
          className="brand-wordmark mx-auto"
          src="/brand/invictus-dark.png"
          alt="Invictus Igor Menezes"
        />

        <div className="my-6 flex justify-center">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-inner">
            <CheckCircle2 size={36} className="stroke-[2.5]" />
          </div>
        </div>

        <p className="auth-kicker">CADASTRO REALIZADO COM SUCESSO</p>
        <h1 id="sucesso-title" className="text-2xl font-bold text-slate-900 mt-1 mb-3">
          Obrigado por se cadastrar!
        </h1>

        <p className="auth-copy text-slate-600 mb-6">
          Sua conta foi criada com sucesso. Agora você já pode entrar na plataforma para definir suas metas, registrar seus hábitos e acompanhar sua evolução.
        </p>

        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-left mb-6 text-xs text-slate-600 space-y-1.5">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
            <Sparkles size={14} className="text-amber-500" />
            <span>Próximo passo:</span>
          </div>
          <p>
            Acesse sua conta com seu e-mail e senha cadastrados para começar seu Diário de Hábitos.
          </p>
        </div>

        <Link
          href="/login"
          className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all duration-200 text-base"
        >
          <span>Fazer Login</span>
          <ArrowRight size={18} />
        </Link>

        <p className="auth-switch mt-5 text-xs text-slate-400">
          Invictus Igor Menezes • Acompanhamento Nutricional
        </p>
      </section>
    </main>
  )
}
