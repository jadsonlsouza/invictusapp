'use client'

import { useLinkStatus } from 'next/link'
import { LoaderCircle } from 'lucide-react'

export function NavigationPending() {
  const { pending } = useLinkStatus()
  if (!pending) return null

  return (
    <span role="status" className="pointer-events-none absolute inset-0 rounded-[inherit] bg-slate-700/25 ring-1 ring-inset ring-amber-400/40">
      <LoaderCircle aria-hidden="true" size={12} className="absolute right-1 top-1 text-amber-400 motion-safe:animate-spin" />
      <span className="sr-only">Abrindo tela…</span>
    </span>
  )
}
