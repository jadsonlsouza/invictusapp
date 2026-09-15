import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = { title: 'Invictus', description: 'Acompanhamento nutricional Invictus' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>
}
