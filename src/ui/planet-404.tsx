import { useId } from 'react'
import { planetArt } from '../lib/planet-404-art.ts'

/** Planet 404 with its flag, drawn flat after the 3D one (feature 011, research R10). */
export function FlatPlanet({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg
      viewBox="0 0 400 400"
      className={className}
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: planetArt(id) }}
    />
  )
}
