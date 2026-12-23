// The station (Experience), one module per role, and the relay beacon (Contact) on its holder:
// both ride the station's orbit, the holder turned to face along it (the flight study).
import {
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
  TorusGeometry,
  BoxGeometry,
  Color,
  Vector2,
} from 'three'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import { shared, track } from '../materials/toon.ts'
import { bare, merged, type Colour } from './build.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

/** The beacon's two colours, parsed once (no colour string read in a frame). */
const LAMP_ON = new Color(palette.red)
const LAMP_OFF = new Color(palette.ink)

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
  const count = Math.max(1, Math.min(MODULES.length, modules))
  for (let i = 0; i < count; i++) {
    const c = MODULES[i]!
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

function beaconModel(): Group {
  const raw = new Group()
  const mast = bare(new CylinderGeometry(0.06, 0.09, 2.2, 8), 'cream')
  mast.position.y = 0.2
  const dish = bare(
    new LatheGeometry([new Vector2(0, 0), new Vector2(0.5, 0.12), new Vector2(0.72, 0.34)], 20),
    'cream',
  )
  dish.position.y = 0.6
  dish.rotation.z = 0.9
  raw.add(mast, dish)
  return raw
}

export interface StationBody extends Body {
  /** Places the holder at orbit angle `angle` (radians). */
  place: (angle: number) => void
}

export function createStation(modules: number): StationBody {
  const holder = new Group()
  const station = merged(stationModel(modules), 0.05)
  station.scale.setScalar(0.62)
  station.rotation.x = 0.25
  const beacon = merged(beaconModel(), 0.04)
  // The light blinks between red and ink: its own material, not the shared flat red.
  const lamp = shared('beacon:lamp', () => new MeshBasicMaterial({ color: palette.red }))
  const light = new Mesh(track(new SphereGeometry(0.17, 12, 8)), lamp)
  light.position.y = 1.38
  beacon.add(light)
  beacon.position.set(0, 0, LAYOUT.beacon.offset)
  holder.add(station, beacon)
  const r = LAYOUT.station.orbit
  return {
    object: holder,
    place: (angle) => {
      holder.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      holder.rotation.y = -angle
    },
    tick: ({ dt, time, reduced }) => {
      if (!reduced) station.rotation.y += dt * motion.ambient.stationSpin
      // On for most of each second, off briefly: well under 3 flashes a second (motion.md).
      const on = reduced || Math.sin(((time * 1000) / motion.ambient.blink) * Math.PI * 2) > -0.2
      lamp.color.copy(on ? LAMP_ON : LAMP_OFF)
    },
  }
}
