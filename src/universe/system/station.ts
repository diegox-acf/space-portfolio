// The space station (Experience) in low orbit around Earth, one docked module per role (FR-006).
import { CapsuleGeometry, CylinderGeometry, Group, Mesh, TorusGeometry, BoxGeometry } from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { baked, bare, toonColours, withHull, type Colour } from './build.ts'
import { createAsides, inTheWay } from '../logic/aside.ts'
import type { Placed } from '../logic/range.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

const MODULES: readonly Colour[] = ['orange', 'teal', 'sun', 'red', 'cream']

function stationModel(modules: number): Group {
  const raw = new Group()
  raw.add(bare(new CylinderGeometry(0.42, 0.42, 2.4, 24), 'cream'))
  for (const y of [1.35, -1.35]) {
    const cap = bare(new CylinderGeometry(0.26, 0.42, 0.3, 24), 'red')
    cap.position.y = y
    if (y < 0) cap.rotation.x = Math.PI
    raw.add(cap)
  }
  const hub = bare(new TorusGeometry(0.62, 0.1, 10, 40), 'horizon')
  hub.rotation.x = Math.PI / 2
  raw.add(hub)
  const count = Math.max(1, modules)
  for (let i = 0; i < count; i++) {
    // The role tabs repeat the colours the same way.
    const c = MODULES[i % MODULES.length]!
    const arm = new Group()
    arm.rotation.y = (i * Math.PI * 2) / count
    raw.add(arm)
    const port = bare(new CylinderGeometry(0.16, 0.16, 0.3, 16), 'horizon')
    port.rotation.z = Math.PI / 2
    port.position.x = 0.62
    const mod = bare(new CapsuleGeometry(0.3, 0.9, 6, 18), c)
    mod.rotation.z = Math.PI / 2
    mod.position.x = 1.4
    const patch = bare(new CylinderGeometry(0.2, 0.2, 0.06, 28), c === 'cream' ? 'orange' : 'cream')
    patch.rotation.z = Math.PI / 2
    patch.position.x = 2.17
    arm.add(port, mod, patch)
  }
  const mast = bare(new CylinderGeometry(0.05, 0.05, 4.6, 8), 'cream')
  mast.rotation.z = Math.PI / 2
  mast.position.y = 1.05
  raw.add(mast)
  for (const s of [-1, 1]) {
    const panel = bare(new BoxGeometry(1.5, 0.05, 0.8), 'horizon')
    panel.position.set(s * 1.55, 1.05, 0)
    const bar = bare(new BoxGeometry(0.06, 0.07, 0.82), 'sun')
    bar.position.set(s * 1.55, 1.05, 0)
    raw.add(panel, bar)
  }
  return raw
}

export function createStation(modules: number): Body {
  const geometry = baked(stationModel(modules))
  const station = withHull(new Mesh(geometry, toonColours()), 0.02)
  station.scale.setScalar(LAYOUT.station.scale)
  station.rotation.x = 0.25
  /** Its place, updated in place each frame: looked up once. */
  let at: Placed | undefined
  const aside = createAsides(1)
  return {
    object: station,
    tick: ({ dt, reduced, places, hidden, clear, swell }) => {
      at ??= places.placed.find((d) => d.id === '/experience')
      if (!at) return
      station.position.set(at.x, at.y, at.z)
      const away = hidden.has('earth') || inTheWay(clear, at.x, at.y, at.z, LAYOUT.station.radius)
      const size = aside(0, away, dt, reduced)
      station.scale.setScalar(LAYOUT.station.scale * (swell.get('/experience') ?? 1) * size)
      if (!reduced) station.rotation.y += dt * motion.ambient.stationSpin
    },
  }
}
