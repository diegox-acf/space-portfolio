import type { Metadata } from 'next'
import { hiddenPageMetadata } from '../../src/lib/metadata.ts'
import { LostPage } from '../../src/ui/lost-page.tsx'
import { FlatPlanet } from '../../src/ui/planet-404.tsx'
import './lost.css'

// The build saves this page as 404.html and removes its own address (finalize-export.ts, D-156).
export const metadata: Metadata = hiddenPageMetadata('404')

export default function Lost() {
  return (
    <LostPage>
      <FlatPlanet className="lost-planet" />
    </LostPage>
  )
}
