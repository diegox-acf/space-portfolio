import type { Metadata } from 'next'
import { hiddenPageMetadata } from '../src/lib/metadata.ts'
import { LostPage } from '../src/ui/lost-page.tsx'

// Next.js's own 404 page, for `pnpm dev`: what is deployed is app/lost/page.tsx (D-156).
export const metadata: Metadata = hiddenPageMetadata('404')

export default LostPage
