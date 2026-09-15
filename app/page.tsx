import Link from 'next/link'

export default function Home() {
  return <main className="landing"><div className="landing-content"><p className="wordmark">INVICTUS</p><Link className="login-link" href="/login">Entrar</Link></div></main>
}
