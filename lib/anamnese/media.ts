/** Verify basic magic bytes in addition to the bucket's MIME and size restrictions. */
export function matchesFileSignature(mime: string, bytes: Uint8Array): boolean {
  const ascii = new TextDecoder().decode(bytes)
  if (mime === 'application/pdf') return ascii.startsWith('%PDF-')
  if (mime === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  if (mime === 'image/png') return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)
  if (mime === 'image/webp') return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP'
  return false
}
