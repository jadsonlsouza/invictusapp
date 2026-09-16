import Link from 'next/link'

export default function Home() {
  return <main className="landing"><div className="landing-content"><img className="brand-wordmark" src="/brand/invictus-white.png" alt="Invictus Igor Menezes" /><Link className="login-link" href="/login">Entrar</Link></div></main>
}
