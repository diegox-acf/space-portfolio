// The two belts: the main belt between Mars and Jupiter, with the experiments as named asteroids,
// and the Kuiper belt past Neptune (research R1). Three rock shapes, each one instanced mesh and one
// instanced hull per belt; the named asteroids are bigger, coloured instances. The count drops with
// the tier in place, by `InstancedMesh.count`.
import {
  Color,
  Euler,
  Group,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { motion, palette } from '../../../tokens/generated/tokens.ts'
import type { RunningTier } from '../../state/universe-types.ts'
import { track } from '../materials/toon.ts'
import { inTheWay, stepAside } from '../logic/aside.ts'
import { asteroidAngle } from '../logic/places.ts'
import { seeded } from '../logic/random.ts'
import { instanced, toonColours, type Colour } from './build.ts'
import type { Body, FrameContext } from './body.ts'
import { LAYOUT } from './layout.ts'

const SHAPES = 3
/** The plain rocks' colours by shape: two cream, one muted grey. */
const ROCK: readonly Colour[] = ['cream', 'cream', 'muted']
const NAMED_SCALE = 2.1
const OUTLINE = 0.03
/** A rock's farthest point at scale 1: its radius, pushed out by at most a quarter. */
const ROCK_REACH = 0.32 * 1.25

interface Rock {
  p: Vector3
  rot: Euler
  spin: number
  scale: number
  /** 0…1: less than 1 while it steps out of the landed comet's view (D-129). */
  aside: number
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

export interface BeltsBody extends Body {
  setTier: (tier: RunningTier) => void
}

interface RockBelt {
  group: Group
  setTier: (tier: RunningTier) => void
  /** Turns the belt as a whole to `turn`, and its rocks if they tumble. */
  step: (frame: FrameContext, turn: number) => void
  /** The size of the named asteroid `i`, 1 being its own. */
  swell: (i: number, size: number) => void
}

function rockBelt(
  belt: { inner: number; outer: number; rocks: Record<RunningTier, number> },
  shapes: readonly BufferGeometry[],
  size: number,
  seed: number,
  tumbles: boolean,
  named: readonly { angle: number; colour: Colour }[] = [],
): RockBelt {
  const group = new Group()
  const random = seeded(seed)
  const perShape = Math.ceil(belt.rocks.high / SHAPES)
  const sets = shapes.map((geometry, k) => {
    const namedHere = named.filter((_, i) => i % SHAPES === k)
    const { mesh, hull } = instanced(
      geometry,
      toonColours(true),
      perShape + namedHere.length,
      OUTLINE,
    )
    group.add(mesh, hull)
    // Named asteroids first, so a lower tier's smaller count never drops them.
    const rocks: Rock[] = namedHere.map(({ angle }, i) => ({
      p: new Vector3(Math.cos(angle) * LAYOUT.belt.orbit, 0, Math.sin(angle) * LAYOUT.belt.orbit),
      rot: new Euler(i, i * 2, 0),
      spin: 0.3 + i * 0.07,
      scale: NAMED_SCALE,
      aside: 1,
    }))
    const colour = new Color()
    namedHere.forEach((d, i) => mesh.setColorAt(i, colour.set(palette[d.colour])))
    for (let i = 0; i < perShape; i++) {
      const a = random() * Math.PI * 2
      const r = belt.inner + random() * (belt.outer - belt.inner)
      rocks.push({
        p: new Vector3(Math.cos(a) * r, (random() - 0.5) * 0.8, Math.sin(a) * r),
        rot: new Euler(random() * 6, random() * 6, 0),
        spin: (random() - 0.5) * motion.ambient.rockSpin,
        scale: (0.5 + random() * 1.1) * size,
        aside: 1,
      })
      mesh.setColorAt(namedHere.length + i, colour.set(palette[ROCK[k]!]))
    }
    return { mesh, hull, rocks, named: namedHere.length }
  })

  const m = new Matrix4()
  const q = new Quaternion()
  const s = new Vector3()
  const place = (count: (set: (typeof sets)[number]) => number) => {
    for (const set of sets) {
      for (let i = 0; i < count(set); i++) {
        const rock = set.rocks[i]!
        q.setFromEuler(rock.rot)
        m.compose(rock.p, q, s.setScalar(rock.scale * rock.aside))
        set.mesh.setMatrixAt(i, m)
      }
      set.mesh.instanceMatrix.needsUpdate = true
    }
  }
  place((set) => set.rocks.length)
  const drawnNow = (set: (typeof sets)[number]) => set.mesh.count
  /** Some rock isn't back at its own size yet. */
  let stepping = false
  const swell = (i: number, size: number) => {
    const set = sets[i % SHAPES]!
    const at = Math.floor(i / SHAPES)
    const rock = set.rocks[at]!
    if (rock.scale === NAMED_SCALE * size) return
    rock.scale = NAMED_SCALE * size
    q.setFromEuler(rock.rot)
    set.mesh.setMatrixAt(at, m.compose(rock.p, q, s.setScalar(rock.scale * rock.aside)))
    set.mesh.instanceMatrix.needsUpdate = true
  }
  return {
    swell,
    group,
    setTier: (next) => {
      const plain = Math.ceil(belt.rocks[next] / SHAPES)
      for (const set of sets) set.mesh.count = set.hull.count = set.named + plain
    },
    step: ({ dt, reduced, clear }, turn) => {
      group.rotation.y = turn
      const turning = tumbles && !reduced && dt > 0
      let moved = turning
      // Grown back after the comet, nothing is left to do here.
      if (clear.on || stepping) {
        const cos = Math.cos(turn)
        const sin = Math.sin(turn)
        stepping = false
        for (const set of sets)
          for (let i = 0; i < set.mesh.count; i++) {
            const rock = set.rocks[i]!
            const { x, y, z } = rock.p
            const away = inTheWay(
              clear,
              x * cos + z * sin,
              y,
              z * cos - x * sin,
              ROCK_REACH * rock.scale + OUTLINE,
            )
            const next = stepAside(rock.aside, away, dt, reduced)
            if (next !== rock.aside) moved = true
            rock.aside = next
            if (next < 1) stepping = true
          }
      }
      if (turning)
        for (const set of sets)
          for (let i = 0; i < set.mesh.count; i++) {
            const rock = set.rocks[i]!
            rock.rot.x += dt * rock.spin
            rock.rot.y += dt * rock.spin * 0.6
          }
      // Only the rocks this tier draws.
      if (moved) place(drawnNow)
    },
  }
}

/** `asteroids`: the destinations that are named asteroids, in order. */
export function createBelts(asteroids: readonly string[], tier: RunningTier): BeltsBody {
  const shapes = Array.from({ length: SHAPES }, (_, k) => rockShape(k))
  const { angles, colours } = LAYOUT.belt
  const named = asteroids.map((_, i) => ({
    angle: asteroidAngle(i),
    colour: colours[i % angles.length]!,
  }))
  const main = rockBelt(LAYOUT.belt, shapes, 1, 2026, true, named)
  // Far and slow: its rocks don't tumble.
  const kuiper = rockBelt(LAYOUT.kuiper, shapes, 0.7, 31, false)
  const object = new Group()
  object.add(main.group, kuiper.group)
  const setTier = (next: RunningTier) => {
    main.setTier(next)
    kuiper.setTier(next)
  }
  setTier(tier)
  return {
    object,
    setTier,
    tick: (frame) => {
      const { places, swell } = frame
      for (let i = 0; i < asteroids.length; i++) main.swell(i, swell.get(asteroids[i]!) ?? 1)
      main.step(frame, places.belt)
      kuiper.step(frame, places.kuiper)
    },
  }
}
