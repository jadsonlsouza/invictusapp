'use client'
import Link from 'next/link'
import { useState } from 'react'
import { statusLabels } from '@/lib/insights/patients'

export type PatientSummary = { id: string; name: string; email: string; status: keyof typeof statusLabels; flags: string[] }
export function PatientFilters({ patients }: { patients: PatientSummary[] }) {
  const [search, setSearch] = useState(''), [status, setStatus] = useState('all'), [clinical, setClinical] = useState('all')
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const filtered = patients.filter(patient => normalize(`${patient.name} ${patient.email}`).includes(normalize(search.trim())) && (status === 'all' || patient.status === status) && (clinical === 'all' || patient.flags.includes(clinical)))
  return <><div className="patient-filters"><label>Buscar paciente<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Nome ou e-mail" /></label><label>Status do plano<select value={status} onChange={event => setStatus(event.target.value)}><option value="all">Todos</option>{Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label>Condição clínica<select value={clinical} onChange={event => setClinical(event.target.value)}><option value="all">Todas</option>{['Doenças', 'Cirurgias', 'Medicação', 'Alergias', 'Restrições'].map(label => <option key={label}>{label}</option>)}</select></label></div>
    <p role="status">{filtered.length} paciente(s) encontrado(s)</p><ul className="review-list">{filtered.map(patient => <li key={patient.id} className="review-row"><div className="review-row-heading"><Link href={`/nutricionista/pacientes/${patient.id}`}>{patient.name}</Link><span>{statusLabels[patient.status]}</span></div><p>{patient.email}</p>{patient.flags.length > 0 && <p>{patient.flags.join(' · ')}</p>}</li>)}</ul>{!filtered.length && <p>Nenhum paciente corresponde aos filtros.</p>}
  </>
}
