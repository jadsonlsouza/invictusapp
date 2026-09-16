'use client'

import { useEffect, useState, useTransition } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { confirmFeedbackUpload, requestFeedbackUpload } from '@/app/(app)/paciente/feedback/actions'
import { feedbackUploadSchema, type FeedbackMedia, type FeedbackMediaKind } from '@/lib/feedback/schema'

const labels = { front: 'Foto de frente', side: 'Foto de lado', back: 'Foto de costas', diary: 'Imagem do diário alimentar' }

export function FeedbackUpload({ kind, file, onUploaded, onPending }: { kind: FeedbackMediaKind; file?: FeedbackMedia; onUploaded: (file: FeedbackMedia) => void; onPending: (pending: boolean) => void }) {
  const [error, setError] = useState('')
  const [preview, setPreview] = useState('')
  const [pending, startTransition] = useTransition()
  useEffect(() => {
    let active = true
    if (file?.path) createClient().storage.from('clinical-media').createSignedUrl(file.path, 300).then(({ data }) => { if (active) setPreview(data?.signedUrl ?? '') })
    return () => { active = false }
  }, [file?.path])
  return <div className="upload-card min-w-0 overflow-hidden">
    <label className="block min-w-0 break-words">{labels[kind]} (opcional)<input className="mt-2 block w-full max-w-full min-w-0 overflow-hidden text-xs" type="file" accept="image/jpeg,image/png,image/webp" disabled={pending} onChange={event => {
      const selected = event.target.files?.[0]
      if (!selected) return
      const valid = feedbackUploadSchema.safeParse({ kind, mime: selected.type, size: selected.size })
      if (!valid.success) { setError('Envie JPEG, PNG ou WebP de até 10 MB.'); event.target.value = ''; return }
      onPending(true)
      startTransition(async () => {
        setError('')
        try {
          const upload = await requestFeedbackUpload(valid.data)
          const { error } = await createClient().storage.from('clinical-media').uploadToSignedUrl(upload.path, upload.token, selected, { contentType: selected.type })
          if (error) throw new Error('Falha no envio. Selecione a imagem novamente para tentar.')
          onUploaded(await confirmFeedbackUpload({ kind, path: upload.path }))
        } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível enviar a imagem.') }
        finally { onPending(false) }
      })
    }} /></label>
    <small>JPEG, PNG ou WebP. Até 10 MB por imagem.</small>
    {pending && <p role="status">Enviando e verificando imagem…</p>}
    {preview && <Image src={preview} alt={labels[kind]} width={180} height={220} unoptimized />}
    {file && <p className="clinical-hint">Imagem pronta. Ela será vinculada ao enviar o feedback.</p>}
    {error && <p role="alert">{error}</p>}
  </div>
}
