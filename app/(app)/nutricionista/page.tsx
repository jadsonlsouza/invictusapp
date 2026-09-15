import Link from 'next/link'

export default function NutritionistPage() {
  return <main className="app-shell"><h1>Área da nutricionista</h1><Link className="login-link" href="/nutricionista/pacientes/novo">Cadastrar paciente</Link></main>
}
