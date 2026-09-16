'use client'

import { useEffect, useState, useTransition } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { confirmIntakeUpload, requestIntakeUpload } from '@/app/(app)/anamnese/actions'
import { type MediaKind, uploadSchema } from '@/lib/anamnese/schema'

const labels = { exam: 'Exame em PDF (opcional)', front: 'Foto de frente', side: 'Foto de lado', back: 'Foto de costas' }

export function PrivateUpload({ kind, path, onUploaded, onPending }: { kind: MediaKind; path?: string; onUploaded: (file: { path: string; mime: string }) => Promise<void>; onPending: (pending: boolean) => void }) {
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')
  const [pending, startTransition] = useTransition()
  useEffect(() => {
    let active = true
    if (path) createClient().storage.from('clinical-media').createSignedUrl(path, 300).then(({ data }) => { if (active) setPreview(data?.signedUrl ?? '') })
    return () => { active = false }
  }, [path])
  return <div className="upload-card min-w-0 overflow-hidden">
    <label className="block min-w-0 break-words">{labels[kind]}<input className="mt-2 block w-full max-w-full min-w-0 overflow-hidden text-xs" aria-label={labels[kind]} type="file" accept={kind === 'exam' ? 'application/pdf' : 'image/jpeg,image/png,image/webp'} disabled={pending} onChange={event => {
      const file = event.target.files?.[0]
      if (!file) return
      const valid = uploadSchema.safeParse({ kind, mime: file.type, size: file.size })
      if (!valid.success) { setError('Formato inválido ou arquivo maior que 10 MB.'); event.target.value = ''; return }
      onPending(true)
      startTransition(async () => {
        setError('')
        try {
          const upload = await requestIntakeUpload({ kind, mime: file.type, size: file.size })
          const { error: uploadError } = await createClient().storage.from('clinical-media').uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type })
          if (uploadError) throw new Error('Falha no envio. Selecione o arquivo novamente para tentar.')
          const confirmed = await confirmIntakeUpload({ kind, path: upload.path })
          await onUploaded(confirmed)
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível enviar. Tente novamente.') }
        finally { onPending(false) }
      })
    }} /></label>
    <small>Até 10 MB. {kind === 'exam' ? 'Somente PDF.' : 'JPEG, PNG ou WebP.'}</small>
    {pending && <p role="status">Enviando e verificando…</p>}
    {preview && (kind === 'exam' ? <a href={preview} target="_blank" rel="noreferrer">Visualizar PDF enviado</a> : <a href={preview} target="_blank" rel="noreferrer"><Image src={preview} alt={labels[kind]} width={180} height={220} unoptimized /></a>)}
    {path && <p className="clinical-hint">Arquivo salvo. Selecione outro arquivo para substituir esta posição.</p>}
    {error && <p role="alert">{error}</p>}
  </div>
}
