// The satellites around Earth (Stack, FR-006): one per category that has tools, two on each of three
// orbits tilted 55°.
import { BoxGeometry, Group, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import { createAsides, inTheWay } from '../logic/aside.ts'
import { aroundEarth, satelliteAngles } from '../logic/places.ts'
import type { Body } from './body.ts'
import { baked, bare, toonColours } from './build.ts'
import { LAYOUT } from './layout.ts'

export function createSatellites(count: number): Body {
  const model = new Group()
  model.add(
    bare(new BoxGeometry(0.11, 0.11, 0.11), 'cream'),
    bare(new BoxGeometry(0.32, 0.02, 0.1), 'teal'),
  )
  const geometry = baked(model)
  geometry.computeBoundingSphere()
  const around = geometry.boundingSphere!.radius * LAYOUT.satellites.scale
  const mesh = new InstancedMesh(geometry, toonColours(), count)
  const aside = createAsides(count)
  mesh.frustumCulled = false
  const m = new Matrix4()
  const q = new Quaternion()
  const p = new Vector3()
  const s = new Vector3().setScalar(LAYOUT.satellites.scale)
  const out = new Vector3()
  const right = new Vector3(1, 0, 0)
  const on = { node: 0, angle: 0 }
  return {
    object: mesh,
    tick: ({ dt, reduced, places, localDate, hidden, clear, swell }) => {
      const size = LAYOUT.satellites.scale * (swell.get('/stack') ?? 1)
      const { earth } = places.bodies
      for (let i = 0; i < count; i++) {
        satelliteAngles(i, localDate, on)
        aroundEarth(LAYOUT.satellites, on.node, on.angle, p)
        q.setFromUnitVectors(right, out.copy(p).normalize())
        p.x += earth.x
        p.y += earth.y
        p.z += earth.z
        const away = hidden.has('earth') || inTheWay(clear, p.x, p.y, p.z, around)
        m.compose(p, q, s.setScalar(size * aside(i, away, dt, reduced)))
        mesh.setMatrixAt(i, m)
      }
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
