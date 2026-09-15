'use client'

import React, { useState, useEffect } from 'react'
import { Camera, Image as ImageIcon, Calendar, ArrowRightLeft } from 'lucide-react'

export type PhotoItem = { kind: string; url: string }
export type PhotoSet = { id: string; label: string; date?: string; photos: PhotoItem[] }

export function PatientPhotoComparison({
  photoSets = [],
  firstSet = null,
  latestSet = null
}: {
  photoSets?: PhotoSet[]
  firstSet?: PhotoSet | null
  latestSet?: PhotoSet | null
}) {
  // Available photo sets
  const availableSets: PhotoSet[] = photoSets.length > 0 
    ? photoSets 
    : [
        ...(firstSet ? [firstSet] : []),
        ...(latestSet && latestSet.id !== firstSet?.id ? [latestSet] : [])
      ]

  // Default: Left is first submission, Right is latest submission
  const [leftSetId, setLeftSetId] = useState<string>(() => {
    return availableSets[0]?.id || firstSet?.id || ''
  })

  const [rightSetId, setRightSetId] = useState<string>(() => {
    if (availableSets.length > 1) {
      return availableSets[availableSets.length - 1].id
    }
    return latestSet?.id || availableSets[0]?.id || ''
  })

  const [view, setView] = useState<'front' | 'side' | 'back'>('front')

  // Keep defaults updated if availableSets changes
  useEffect(() => {
    if (availableSets.length > 0) {
      if (!leftSetId || !availableSets.some(s => s.id === leftSetId)) {
        setLeftSetId(availableSets[0].id)
      }
      if (!rightSetId || !availableSets.some(s => s.id === rightSetId)) {
        setRightSetId(availableSets[availableSets.length - 1].id)
      }
    }
  }, [availableSets, leftSetId, rightSetId])

  const viewLabels: Record<string, string> = {
    front: 'Frente',
    side: 'Lado',
    back: 'Costas'
  }

  const selectedLeftSet = availableSets.find(s => s.id === leftSetId) || availableSets[0] || firstSet
  const selectedRightSet = availableSets.find(s => s.id === rightSetId) || availableSets[availableSets.length - 1] || latestSet

  const leftPhoto = selectedLeftSet?.photos.find(p => p.kind === view)
  const rightPhoto = selectedRightSet?.photos.find(p => p.kind === view)

  const formatOptionLabel = (s: PhotoSet, idx: number, total: number) => {
    const tag = idx === 0 ? ' (Primeiro envio)' : (idx === total - 1 && total > 1) ? ' (Mais recente)' : ''
    if (s.date) {
      return `${s.date} — ${s.label}${tag}`
    }
    return `${s.label}${tag}`
  }

  return (
    <div id="fotos" className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-800">Comparação Fotográfica</h3>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Selecione a data de envio em cada lado para comparar a evolução. Por padrão: primeiro envio vs. mais recente.
          </p>
        </div>

        {/* Dropdown de Posição da Foto */}
        <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
          <label htmlFor="photo-angle-select" className="text-sm font-semibold text-slate-700 whitespace-nowrap">
            Posição da foto:
          </label>
          <select
            id="photo-angle-select"
            value={view}
            onChange={e => setView(e.target.value as 'front' | 'side' | 'back')}
            className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer transition-all shadow-2xs"
          >
            <option value="front">Frente</option>
            <option value="side">Lado</option>
            <option value="back">Costas</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Card 1: Lado Esquerdo */}
        <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 flex flex-col space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-2xs">
                Foto 1 (Lado Esquerdo)
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {selectedLeftSet?.date ? `Data: ${selectedLeftSet.date}` : selectedLeftSet?.label}
              </span>
            </div>

            {/* Lista suspensa a partir da data de envio */}
            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
              <Calendar size={13} className="text-blue-600" /> Escolha o dia do envio:
            </label>
            {availableSets.length > 0 ? (
              <select
                value={leftSetId}
                onChange={e => setLeftSetId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer shadow-2xs transition-all"
              >
                {availableSets.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {formatOptionLabel(s, idx, availableSets.length)}
                  </option>
                ))}
              </select>
            ) : (
              <div className="text-xs text-slate-500 bg-white p-2.5 rounded-xl border border-slate-200">
                Nenhum envio fotográfico disponível
              </div>
            )}
          </div>

          <div className="relative aspect-[3/4] bg-slate-200 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200 shadow-inner">
            {leftPhoto ? (
              <img
                src={leftPhoto.url}
                alt={`Foto 1 - ${selectedLeftSet?.label || ''} - ${viewLabels[view]}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-6 text-slate-400 flex flex-col items-center">
                <ImageIcon className="w-12 h-12 mb-2 stroke-[1.5] text-slate-400" />
                <p className="text-sm font-bold text-slate-600">Foto de {viewLabels[view]} não enviada</p>
                <p className="text-xs text-slate-400 mt-1">no envio selecionado ({selectedLeftSet?.date || selectedLeftSet?.label || 'Data'})</p>
              </div>
            )}
            <span className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-3 py-1 rounded-lg">
              {viewLabels[view]}
            </span>
            {selectedLeftSet?.date && (
              <span className="absolute top-3 left-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                {selectedLeftSet.date}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Lado Direito */}
        <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 flex flex-col space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 shadow-2xs">
                Foto 2 (Lado Direito)
              </span>
              <span className="text-xs font-semibold text-blue-600">
                {selectedRightSet?.date ? `Data: ${selectedRightSet.date}` : selectedRightSet?.label}
              </span>
            </div>

            {/* Lista suspensa a partir da data de envio */}
            <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1.5">
              <Calendar size={13} className="text-blue-600" /> Escolha o dia do envio:
            </label>
            {availableSets.length > 0 ? (
              <select
                value={rightSetId}
                onChange={e => setRightSetId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-bold text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none cursor-pointer shadow-2xs transition-all"
              >
                {availableSets.map((s, idx) => (
                  <option key={s.id} value={s.id}>
                    {formatOptionLabel(s, idx, availableSets.length)}
                  </option>
                ))}
              </select>
            ) : (
              <div className="text-xs text-slate-500 bg-white p-2.5 rounded-xl border border-slate-200">
                Nenhum envio fotográfico disponível
              </div>
            )}
          </div>

          <div className="relative aspect-[3/4] bg-slate-200 rounded-xl overflow-hidden flex items-center justify-center border border-slate-200 shadow-inner">
            {rightPhoto ? (
              <img
                src={rightPhoto.url}
                alt={`Foto 2 - ${selectedRightSet?.label || ''} - ${viewLabels[view]}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center p-6 text-slate-400 flex flex-col items-center">
                <ImageIcon className="w-12 h-12 mb-2 stroke-[1.5] text-slate-400" />
                <p className="text-sm font-bold text-slate-600">Foto de {viewLabels[view]} não enviada</p>
                <p className="text-xs text-slate-400 mt-1">no envio selecionado ({selectedRightSet?.date || selectedRightSet?.label || 'Data'})</p>
              </div>
            )}
            <span className="absolute bottom-3 left-3 bg-black/75 backdrop-blur-xs text-white text-xs font-bold px-3 py-1 rounded-lg">
              {viewLabels[view]}
            </span>
            {selectedRightSet?.date && (
              <span className="absolute top-3 left-3 bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md">
                {selectedRightSet.date}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
