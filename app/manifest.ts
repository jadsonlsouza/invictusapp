import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return { id: '/', name: 'Invictus — Acompanhamento nutricional', short_name: 'Invictus', description: 'Seu acompanhamento nutricional Invictus.', lang: 'pt-BR', start_url: '/', scope: '/', display: 'standalone', background_color: '#081A33', theme_color: '#081A33', icons: [
    { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ] }
}
