'use client'
import { useEffect } from 'react'
export function PwaRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => { /* The application remains usable if installation is unavailable. */ })
  }, [])
  return null
}
