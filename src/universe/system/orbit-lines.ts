// Faint orbit lines for the ring, the station and the planets: one line set for all.
import { Float32BufferAttribute, BufferGeometry, LineBasicMaterial, LineSegments } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { shared, track } from '../materials/toon.ts'
import type { Body } from './body.ts'

const SEGMENTS = 160

export function createOrbitLines(radii: readonly number[]): Body {
  const points: number[] = []
  for (const r of radii)
    for (let i = 0; i < SEGMENTS; i++) {
      const a0 = (i / SEGMENTS) * Math.PI * 2
      const a1 = ((i + 1) / SEGMENTS) * Math.PI * 2
      points.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r)
    }
  const geometry = track(new BufferGeometry())
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  const material = shared(
    'system:orbits',
    () => new LineBasicMaterial({ color: palette.cream, transparent: true, opacity: 0.16 }),
  )
  return { object: new LineSegments(geometry, material) }
}
