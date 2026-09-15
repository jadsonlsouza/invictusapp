import Link from 'next/link'

export default function PatientPage() {
  return <main className="app-shell"><h1>Área do paciente</h1><Link className="login-link" href="/paciente/feedback">Feedback semanal</Link></main>
}
