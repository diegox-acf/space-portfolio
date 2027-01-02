import { useId } from 'react'
import { PATCH_BOX, patchArt } from '../lib/planet-404-art.ts'
import { useFound } from '../state/found-404.ts'
import { MissionPatch } from './mission-patch.tsx'

/** The "4 0 4" patch: a variant of the mission patch for whoever has found the planet (B3). */
export function Patch404({ size = 'small' }: { size?: 'small' | 'large' }) {
  const id = useId()
  return (
    <svg
      viewBox={`0 0 ${PATCH_BOX} ${PATCH_BOX}`}
      className={`patch-${size} shrink-0`}
      data-patch="404"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: patchArt(id) }}
    />
  )
}

/** The corner of the flight and of tonight's sky (H2): only the picture changes. */
export function CornerPatch() {
  return useFound() ? <Patch404 /> : <MissionPatch size="small" />
}
