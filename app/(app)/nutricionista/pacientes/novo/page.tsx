import Link from 'next/link'
import { CreatePatientForm } from '@/components/patients/create-patient-form'

export default function NewPatientPage() {
  return <main className="clinical-shell"><div className="clinical-card"><Link href="/nutricionista">← Painel</Link><p className="clinical-kicker">INVICTUS / PACIENTES</p><h1>Novo paciente</h1><p className="clinical-hint">Organize o acompanhamento desde o primeiro dia.</p><CreatePatientForm /></div></main>
}
