'use client'
import Link from 'next/link'
import { useState } from 'react'
import { Search, Users } from 'lucide-react'
import { statusLabels } from '@/lib/insights/patients'

export type PatientSummary = { id: string; name: string; email: string; status: keyof typeof statusLabels; flags: string[] }

const statusColors: Record<string, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  expiring: 'bg-amber-100 text-amber-700',
  expired: 'bg-rose-100 text-rose-700',
  inactive: 'bg-slate-100 text-slate-700'
}

export function PatientFilters({ patients }: { patients: PatientSummary[] }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [clinical, setClinical] = useState('all')
  
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const filtered = patients.filter(patient => 
    normalize(`${patient.name} ${patient.email}`).includes(normalize(search.trim())) && 
    (status === 'all' || patient.status === status) && 
    (clinical === 'all' || patient.flags.includes(clinical))
  )

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input 
            type="search" 
            value={search} 
            onChange={event => setSearch(event.target.value)} 
            placeholder="Nome ou e-mail" 
            className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
          />
        </div>
        <select 
          value={status} 
          onChange={event => setStatus(event.target.value)}
          className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">Todos os status</option>
          {Object.entries(statusLabels).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <select 
          value={clinical} 
          onChange={event => setClinical(event.target.value)}
          className="w-full px-4 py-3 border border-slate-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="all">Todas as condições</option>
          {['Doenças', 'Cirurgias', 'Medicação', 'Alergias', 'Restrições'].map(label => (
            <option key={label} value={label}>{label}</option>
          ))}
        </select>
      </div>

      <p role="status" className="text-sm text-slate-500 mb-4 flex items-center gap-2">
        <Users className="w-4 h-4" />
        {filtered.length} paciente(s) encontrado(s)
      </p>

      {filtered.length > 0 ? (
        <ul className="space-y-3">
          {filtered.map(patient => (
            <li key={patient.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-lg flex-shrink-0">
                    {patient.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <Link href={`/nutricionista/pacientes/${patient.id}`} className="font-bold text-slate-900 hover:text-blue-600 text-lg">
                      {patient.name}
                    </Link>
                    <p className="text-sm text-slate-500">{patient.email}</p>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-2">
                  {patient.flags.map(flag => (
                    <span key={flag} className="bg-slate-100 text-slate-600 px-2 py-1 rounded-md text-xs border border-slate-200">
                      {flag}
                    </span>
                  ))}
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColors[patient.status] || 'bg-slate-100 text-slate-700'}`}>
                    {statusLabels[patient.status]}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500">
          Nenhum paciente corresponde aos filtros.
        </div>
      )}
    </div>
  )
}
