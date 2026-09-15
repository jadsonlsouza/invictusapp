import type { Metadata, Viewport } from 'next'
import { PwaRegistration } from '@/components/pwa-registration'
import './globals.css'

export const metadata: Metadata = { title: 'Invictus', description: 'Acompanhamento nutricional Invictus' }
export const viewport: Viewport = { themeColor: '#081A33', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR" suppressHydrationWarning><body suppressHydrationWarning><PwaRegistration />{children}</body></html>
}
