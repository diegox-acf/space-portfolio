// The missions' craft (FR-007), one instanced mesh per model: flybys on their bent paths, orbiters,
// landers and entry probes, placed by logic/missions.ts. The deep-space probes (extras) are the same
// model as the flyby.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Quaternion,
  SphereGeometry,
  Vector3,
  type InstancedMesh,
} from 'three'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import type { Mission } from '../../lib/missions.ts'
import { createAsides, inTheWay } from '../logic/aside.ts'
import { craftSpots, flybyPath, placeCraft, type CraftModel } from '../logic/missions.ts'
import { spinOf } from '../logic/places.ts'
import type { Placed } from '../logic/range.ts'
import { shared, track } from '../materials/toon.ts'
import { BODIES } from './bodies.ts'
import type { Body } from './body.ts'
import { baked, bare, instanced, toonColours } from './build.ts'
import { moonTurn } from './moon.ts'

const RAD = Math.PI / 180

function flybyModel(): Group {
  const g = new Group()
  g.add(bare(new CylinderGeometry(0.22, 0.22, 0.2, 10), 'cream'))
  const dish = bare(new ConeGeometry(0.5, 0.18, 20, 1, true), 'cream')
  dish.rotation.x = Math.PI
  dish.position.y = 0.22
  const boom = bare(new CylinderGeometry(0.02, 0.02, 1.3, 6), 'cream')
  boom.rotation.z = Math.PI / 2
  boom.position.x = 0.7
  const power = bare(new CylinderGeometry(0.06, 0.06, 0.3, 8), 'orangeInk')
  power.rotation.z = Math.PI / 2
  power.position.x = -0.5
  g.add(dish, boom, power)
  return g
}

function orbiterModel(): Group {
  const g = new Group()
  g.add(bare(new BoxGeometry(0.5, 0.4, 0.4), 'sun'))
  for (const s of [-1, 1]) {
    const panel = bare(new BoxGeometry(0.9, 0.03, 0.34), 'teal')
    panel.position.x = s * 0.72
    g.add(panel)
  }
  const dish = bare(new ConeGeometry(0.24, 0.12, 16, 1, true), 'cream')
  dish.position.y = 0.28
  g.add(dish)
  return g
}

function landerModel(): Group {
  const g = new Group()
  const box = bare(new BoxGeometry(0.46, 0.26, 0.46), 'sun')
  box.position.y = 0.36
  g.add(box)
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const leg = bare(new CylinderGeometry(0.025, 0.025, 0.45, 6), 'cream')
      leg.position.set(x * 0.27, 0.18, z * 0.27)
      leg.rotation.set(z * 0.45, 0, -x * 0.45)
      const pad = bare(new CylinderGeometry(0.07, 0.07, 0.03, 10), 'cream')
      pad.position.set(x * 0.36, 0.01, z * 0.36)
      g.add(leg, pad)
    }
  const dish = bare(new ConeGeometry(0.14, 0.07, 12, 1, true), 'cream')
  dish.position.y = 0.58
  g.add(dish)
  return g
}

function entryModel(): Group {
  const g = new Group()
  const shield = bare(new ConeGeometry(0.22, 0.26, 18), 'orangeInk')
  shield.rotation.x = Math.PI
  const cap = bare(new SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'cream')
  cap.position.y = 0.02
  g.add(shield, cap)
  return g
}

const MODELS: Record<CraftModel, () => Group> = {
  flyby: flybyModel,
  orbiter: orbiterModel,
  lander: landerModel,
  entry: entryModel,
}

const PROBE_SCALE = 1.4
/** Dashes along a flyby's path, and its samples per dash. */
const DASHES = 20
/** Where a dash starts and ends, as shares of its step. */
const DASH = [0, 0.55] as const

export function createCraft(missions: readonly Mission[], probeIds: readonly string[]): Body {
  const object = new Group()
  const spots = craftSpots(missions, (body) => BODIES[body].size)
  const flybys = spots.filter((s) => s.model === 'flyby')

  const meshes = new Map<CraftModel, InstancedMesh>()
  for (const model of Object.keys(MODELS) as CraftModel[]) {
    const count =
      spots.filter((s) => s.model === model).length + (model === 'flyby' ? probeIds.length : 0)
    if (count === 0) continue
    const { mesh, hull } = instanced(baked(MODELS[model]()), toonColours(), count, 0.025)
    meshes.set(model, mesh)
    object.add(mesh, hull)
  }

  // Every flyby's dashed path in one line set, moved with its planet.
  const path = new Float32Array(flybys.length * DASHES * 6)
  const attribute = new BufferAttribute(path, 3)
  if (flybys.length > 0) {
    const geometry = track(new BufferGeometry())
    geometry.setAttribute('position', attribute)
    const lines = new LineSegments(
      geometry,
      shared('system:flybys', () => new LineBasicMaterial({ color: palette.cream })),
    )
    lines.frustumCulled = false
    object.add(lines)
  }

  const up = new Vector3(0, 1, 0)
  const top = new Vector3()
  const p = new Vector3()
  const q = new Quaternion()
  const turn = new Quaternion()
  const s = new Vector3()
  const m = new Matrix4()
  const at = { x: 0, y: 0, z: 0, ux: 0, uy: 1, uz: 0, turn: 0 }
  const point = { x: 0, y: 0, z: 0 }
  /** The probes' places, updated in place each frame: looked up once. */
  let probes: Placed[] | null = null
  /** The missions' craft first, then the probes. */
  const aside = createAsides(spots.length + probeIds.length)
  const reach = (model: CraftModel) => {
    const { geometry } = meshes.get(model)!
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    return geometry.boundingSphere!.radius
  }
  const used = new Map<CraftModel, number>()
  const put = (model: CraftModel) => {
    const i = used.get(model) ?? 0
    used.set(model, i + 1)
    meshes.get(model)!.setMatrixAt(i, m)
  }

  return {
    object,
    tick: ({ dt, places, localDate, time, reduced, hidden, clear, swell }) => {
      used.clear()
      for (let i = 0; i < spots.length; i++) {
        const spot = spots[i]!
        const body = BODIES[spot.body]
        const centre = places.bodies[spot.body]
        const spin = spot.body === 'moon' ? moonTurn(places) : spinOf(body.dayHours, localDate)
        placeCraft(spot, localDate, spin, body.tilt * RAD, at)
        // On a body that grows, a lander stays on its ground.
        const k = swell.get(spot.body) ?? 1
        p.set(centre.x + at.x * k, centre.y + at.y * k, centre.z + at.z * k)
        q.setFromUnitVectors(up, top.set(at.ux, at.uy, at.uz))
        q.multiply(turn.setFromAxisAngle(up, at.turn))
        const away = inTheWay(clear, p.x, p.y, p.z, reach(spot.model) * spot.scale)
        const size = spot.scale * aside(i, away, dt, reduced)
        m.compose(p, q, s.setScalar(hidden.has(spot.body) ? 0 : size))
        put(spot.model)
      }
      // The probes look back at the sun, bobbing a little.
      probes ??= places.placed.filter((d) => probeIds.includes(d.id))
      for (let i = 0; i < probes.length; i++) {
        const probe = probes[i]!
        const bob = reduced ? 0 : Math.sin((time + i * 2) * motion.ambient.probeBob) * 0.3
        p.set(probe.x, bob, probe.z)
        q.setFromUnitVectors(up, top.set(-probe.x, 0, -probe.z).normalize())
        const away = inTheWay(clear, p.x, p.y, p.z, reach('flyby') * PROBE_SCALE)
        const size = PROBE_SCALE * aside(spots.length + i, away, dt, reduced)
        m.compose(p, q, s.setScalar(size * (swell.get(probe.id) ?? 1)))
        put('flyby')
      }
      for (const mesh of meshes.values()) mesh.instanceMatrix.needsUpdate = true

      let k = 0
      for (const spot of flybys) {
        const centre = places.bodies[spot.body]
        // Hidden with its body: every dash shrinks to a point.
        const gone = hidden.has(spot.body)
        for (let i = 0; i < DASHES; i++)
          for (const end of DASH) {
            flybyPath(spot, gone ? 0 : ((i + end) / DASHES) * 2 - 1, point)
            path[k++] = centre.x + point.x
            path[k++] = centre.y + point.y
            path[k++] = centre.z + point.z
          }
      }
      attribute.needsUpdate = true
    },
  }
}
