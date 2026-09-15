import { ImageResponse } from 'next/og'
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params
  if (size !== '192' && size !== '512') return new Response('Não encontrado', { status: 404 })
  const dimension = Number(size)
  return new ImageResponse(<div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#081A33', color: '#B9DCFF', fontSize: dimension * .58, fontWeight: 800 }}>I</div>, { width: dimension, height: dimension, headers: { 'Cache-Control': 'public, max-age=86400' } })
}
