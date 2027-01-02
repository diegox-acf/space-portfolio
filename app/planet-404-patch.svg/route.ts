import { patchFile } from '../../src/lib/planet-404-art.ts'

export const dynamic = 'force-static'

// The patch from Planet 404's card (feature 011, research R11). Not in the sitemap (FR-010).
export function GET() {
  return new Response(patchFile(), { headers: { 'Content-Type': 'image/svg+xml' } })
}
