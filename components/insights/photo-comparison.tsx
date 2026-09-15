'use client'
import { useState } from 'react'
import Image from 'next/image'

export type PhotoSet = { id: string; label: string; photos: { kind: string; url: string }[] }
export function PhotoComparison({ sets }: { sets: PhotoSet[] }) {
  const [before, setBefore] = useState(sets[0]?.id ?? '')
  const [after, setAfter] = useState(sets.length > 1 ? sets.at(-1)!.id : '')
  const [view, setView] = useState('front')
  return <section aria-label="Comparação de fotos"><h2>Comparação de fotos</h2><p className="clinical-hint">Anamnese inicial e último feedback. Escolha outros registros para comparar.</p>
    <label>Posição da foto<select value={view} onChange={event => setView(event.target.value)}><option value="front">Frente</option><option value="side">Lado</option><option value="back">Costas</option></select></label>
    <div className="comparison-grid">{[{ label: 'Registro inicial', id: before, set: setBefore }, { label: 'Registro final', id: after, set: setAfter }].map(column => {
      const chosen = sets.find(set => set.id === column.id); const photo = chosen?.photos.find(photo => photo.kind === view)
      return <div key={column.label}><label>{column.label}<select value={column.id} onChange={event => column.set(event.target.value)}>{!column.id && <option value="">Nenhum feedback enviado</option>}{sets.map(set => <option key={set.id} value={set.id}>{set.label}</option>)}</select></label>
        {photo ? <Image unoptimized width={480} height={640} src={photo.url} alt={`${column.label}: ${chosen?.label} — ${view === 'front' ? 'frente' : view === 'side' ? 'lado' : 'costas'}`} className="comparison-photo" /> : <p className="photo-empty">Foto não enviada para esta posição.</p>}
      </div>
    })}</div><p className="clinical-hint">Se as fotos expirarem, atualize a página para carregá-las novamente.</p>
  </section>
}
