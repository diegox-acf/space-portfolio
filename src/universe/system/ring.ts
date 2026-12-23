// The satellite ring (Stack): small boxes with solar panels around the sun, two instanced meshes.
import { BoxGeometry, Euler, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import { toon, track } from '../materials/toon.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

export function createRing(count: number = LAYOUT.ring.satellites): Body {
  const r = LAYOUT.ring.orbit
  const body = new InstancedMesh(
    track(new BoxGeometry(0.22, 0.22, 0.22)),
    toon(palette.cream),
    count,
  )
  const panel = new InstancedMesh(
    track(new BoxGeometry(0.62, 0.03, 0.2)),
    toon(palette.teal),
    count,
  )
  const ring = new Group()
  ring.rotation.x = 0.08
  const m = new Matrix4()
  const q = new Quaternion()
  const p = new Vector3()
  const one = new Vector3(1, 1, 1)
  const e = new Euler()
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2
    p.set(Math.cos(a) * r, Math.sin(i * 1.7) * 0.15, Math.sin(a) * r)
    q.setFromEuler(e.set(0, -a, 0))
    m.compose(p, q, one)
    body.setMatrixAt(i, m)
    panel.setMatrixAt(i, m)
  }
  ring.add(body, panel)
  return {
    object: ring,
    tick: ({ dt, reduced }) => {
      if (!reduced) ring.rotation.y += dt * motion.ambient.ringSpin
    },
  }
}
