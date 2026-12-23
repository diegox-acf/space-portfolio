// The autopilot's dotted path (contracts/controls.md › What the autopilot does): from the ship along
// the rest of the curve to the arrival point, redrawn each frame of a flight, hidden otherwise.
import { BufferAttribute, BufferGeometry, Line, LineDashedMaterial } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import type { AutopilotRun } from '../logic/autopilot.ts'
import { shared, track } from '../materials/toon.ts'

const POINTS = 48

export interface PathLine {
  object: Line
  /** Draws the curve from eased progress `from` to its end, or hides it with `null`. */
  update: (run: AutopilotRun | null, from: number) => void
}

export function createPathLine(): PathLine {
  const positions = new Float32Array(POINTS * 3)
  const distances = new Float32Array(POINTS)
  const geometry = track(new BufferGeometry())
  const attribute = new BufferAttribute(positions, 3)
  // The dash pattern's distances, filled in place: `computeLineDistances()` would make a new GPU
  // buffer every frame.
  const lineDistance = new BufferAttribute(distances, 1)
  geometry.setAttribute('position', attribute)
  geometry.setAttribute('lineDistance', lineDistance)
  const material = shared(
    'system:path',
    () =>
      new LineDashedMaterial({
        color: palette.cream,
        dashSize: 0.6,
        gapSize: 0.5,
        transparent: true,
        opacity: 0.8,
      }),
  )
  const line = new Line(geometry, material)
  line.name = 'autopilot-path'
  line.visible = false
  line.frustumCulled = false
  return {
    object: line,
    update: (run, from) => {
      line.visible = run !== null
      if (!run) return
      let total = 0
      for (let i = 0; i < POINTS; i++) {
        const t = from + ((1 - from) * i) / (POINTS - 1)
        const u = 1 - t
        const x = u * u * run.p0x + 2 * u * t * run.cx + t * t * run.ex
        const z = u * u * run.p0z + 2 * u * t * run.cz + t * t * run.ez
        if (i > 0) total += Math.hypot(x - positions[(i - 1) * 3]!, z - positions[(i - 1) * 3 + 2]!)
        positions[i * 3] = x
        positions[i * 3 + 1] = 0.05
        positions[i * 3 + 2] = z
        distances[i] = total
      }
      attribute.needsUpdate = true
      lineDistance.needsUpdate = true
    },
  }
}
