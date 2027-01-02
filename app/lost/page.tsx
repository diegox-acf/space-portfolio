import type { Metadata } from 'next'
import { hiddenPageMetadata } from '../../src/lib/metadata.ts'
import { LostPage } from '../../src/ui/lost-page.tsx'

// The build saves this page as 404.html and removes its own address (finalize-export.ts, D-156).
export const metadata: Metadata = hiddenPageMetadata('404')

export default LostPage
