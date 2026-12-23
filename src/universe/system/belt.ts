// The asteroid belt with the experiments as named asteroids (research R8): three rock shapes, each
// one instanced mesh and one instanced hull; the named asteroids are bigger, coloured instances.
// The count drops with the tier in place, by `InstancedMesh.count`.
import {
  Color,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { track } from '../materials/toon.ts'
import type { Destination } from '../logic/world.ts'
import { seeded, toonColours, type Colour } from './build.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

const SHAPES = 3
/** The plain rocks' colours by shape: two cream, one muted grey. */
const ROCK: readonly Colour[] = ['cream', 'cream', 'muted']
const NAMED_SCALE = 2.1

interface Rock {
  p: Vector3
  rot: Euler
  spin: number
  scale: number
}

function rockShape(k: number): BufferGeometry {
  // Icosahedron vertices are duplicated per face: weld first, so faces stay joined after the push.
  const ico = new IcosahedronGeometry(0.32, 1)
  ico.deleteAttribute('normal')
  ico.deleteAttribute('uv')
  const geometry = mergeVertices(ico, 1e-4)
  ico.dispose()
  const p = geometry.getAttribute('position')
  const v = new Vector3()
  const random = seeded(7 + k * 13)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).multiplyScalar(0.75 + random() * 0.5)
    p.setXYZ(i, v.x, v.y * 0.8, v.z)
  }
  geometry.computeVertexNormals()
  return track(geometry)
}

export interface BeltBody extends Body {
  /** Turns the belt to orbit angle `angle` (radians); the named asteroids ride it. */
  turn: (angle: number) => void
  setTier: (tier: RunningTier) => void
}

export function createBelt(named: readonly Destination[], tier: RunningTier): BeltBody {
  const group = new Group()
  const random = seeded(2026)
  const most = LAYOUT.belt.rocks.high
  const perShape = Math.ceil(most / SHAPES)
  const sets = Array.from({ length: SHAPES }, (_, k) => {
    const geometry = rockShape(k)
    const namedHere = named.filter((_, i) => i % SHAPES === k)
    const capacity = perShape + namedHere.length
    const mesh = new InstancedMesh(geometry, toonColours(true), capacity)
    const hull = new InstancedMesh(hullOf(geometry), outlineMaterial(0.03), capacity)
    group.add(mesh, hull)
    // Named asteroids first, so a lower tier's smaller count never drops them.
    const rocks: Rock[] = namedHere.map((d, i) => ({
      p: new Vector3(Math.cos(d.angle0) * d.orbit, 0, Math.sin(d.angle0) * d.orbit),
      rot: new Euler(i, i * 2, 0),
      spin: 0.3 + i * 0.07,
      scale: NAMED_SCALE,
    }))
    const colour = new Color()
    namedHere.forEach((d, i) => mesh.setColorAt(i, colour.set(palette[d.colour as Colour])))
    for (let i = 0; i < perShape; i++) {
      const a = random() * Math.PI * 2
      const r = LAYOUT.belt.inner + random() * (LAYOUT.belt.outer - LAYOUT.belt.inner)
      rocks.push({
        p: new Vector3(Math.cos(a) * r, (random() - 0.5) * 0.8, Math.sin(a) * r),
        rot: new Euler(random() * 6, random() * 6, 0),
        spin: (random() - 0.5) * motion.ambient.rockSpin,
        scale: 0.5 + random() * 1.1,
      })
      mesh.setColorAt(namedHere.length + i, colour.set(palette[ROCK[k]!]))
    }
    return { mesh, hull, rocks, named: namedHere.length }
  })

  const m = new Matrix4()
  const q = new Quaternion()
  const s = new Vector3()
  // The hull shares the mesh's matrices, so each frame uploads one buffer per shape; only the
  // rocks this tier draws are composed (tiers only drop).
  for (const set of sets) set.hull.instanceMatrix = set.mesh.instanceMatrix
  const place = () => {
    for (const set of sets) {
      for (let i = 0; i < set.mesh.count; i++) {
        const rock = set.rocks[i]!
        q.setFromEuler(rock.rot)
        m.compose(rock.p, q, s.setScalar(rock.scale))
        set.mesh.setMatrixAt(i, m)
      }
      set.mesh.instanceMatrix.needsUpdate = true
    }
  }
  const setTier = (next: RunningTier) => {
    const plain = Math.ceil(LAYOUT.belt.rocks[next] / SHAPES)
    for (const set of sets) set.mesh.count = set.hull.count = set.named + plain
  }
  setTier(tier)
  place()
  return {
    object: group,
    turn: (angle) => {
      group.rotation.y = -angle
    },
    setTier,
    tick: ({ dt, reduced }) => {
      if (reduced) return
      for (const set of sets)
        for (let i = 0; i < set.mesh.count; i++) {
          const rock = set.rocks[i]!
          rock.rot.x += dt * rock.spin
          rock.rot.y += dt * rock.spin * 0.6
        }
      place()
    },
  }
}
