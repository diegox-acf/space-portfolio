// The hero sky's placeholders (D-071; world-3d.md › Hero sky placeholders): two faint
// constellations and three small planets in the solar system's style, far away so they take the
// far stars' parallax. Feature 09 replaces them with the visitor's real sky. Positions are screen
// fractions per layout, clear of the name, the tagline, the black hole and "plain view"
// (space-hero-review-4.html, B4).
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshToonMaterial,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type Material,
  type PerspectiveCamera,
} from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { outlineMaterial } from '../materials/outline.ts'
import { flat, toon, toonRamp } from '../materials/toon.ts'
import { DEPTH, at, halfWidth, type LayoutName } from './layout.ts'

type Colour = keyof typeof palette
/** x, y as fractions of the stage, then a size as a fraction of its width. */
type Spot = readonly [number, number, number]

export const SKY: Record<
  LayoutName,
  { dipper: Spot; w: Spot; ringed: Spot; red: Spot; orange: Spot }
> = {
  laptop: {
    dipper: [0.2, 0.11, 0.16],
    w: [0.64, 0.56, 0.12],
    ringed: [0.92, 0.63, 0.014],
    red: [0.6, 0.74, 0.011],
    orange: [0.44, 0.2, 0.007],
  },
  phone: {
    dipper: [0.24, 0.33, 0.26],
    w: [0.76, 0.34, 0.22],
    ringed: [0.9, 0.39, 0.024],
    red: [0.1, 0.06, 0.026],
    orange: [0.12, 0.67, 0.016],
  },
}

// Two made-up figures in the spirit of real ones: a dipper and a W.
const DIPPER = [
  [0, 0.1],
  [0.18, 0.04],
  [0.33, 0.06],
  [0.46, 0.16],
  [0.5, 0.38],
  [0.78, 0.42],
  [0.82, 0.2],
  [0.46, 0.16],
] as const
const W = [
  [0, 0],
  [0.22, 0.34],
  [0.45, 0.12],
  [0.68, 0.36],
  [0.95, 0.06],
] as const

const RINGED: Colour[] = ['teal', 'teal', 'cream', 'teal', 'tealInk', 'teal', 'teal', 'cream']
const ORANGE: Colour[] = ['orange', 'orange', 'sun', 'orange', 'orangeInk', 'orange', 'orange']
const CRATERS = [
  [-0.35, 0.3, 0.22],
  [0.3, -0.1, 0.16],
  [-0.05, -0.45, 0.12],
  [0.45, 0.42, 0.09],
] as const

/** Screen pixels for the ink lines and the constellation stars. */
const PX = { outline: 1.6, ring: 1.2, star: 2.2 }
const LINE_OPACITY = 0.35

/**
 * The hull for an ink outline: shared vertices and smooth normals, so it has no cracks. Like
 * `hullOf` (materials/outline.ts), but not cached: the sky frees its own on every layout.
 */
function hull(geometry: BufferGeometry) {
  const copy = new BufferGeometry()
  copy.setAttribute('position', geometry.getAttribute('position').clone())
  if (geometry.index) copy.setIndex(geometry.index.clone())
  const merged = mergeVertices(copy, 1e-4)
  copy.dispose()
  merged.computeVertexNormals()
  return merged
}

/** A sphere whose latitude rows take the given colours, top to bottom (the model samples'). */
function bandedSphere(radius: number, rows: Colour[]) {
  const geometry = new SphereGeometry(radius, 32, rows.length).toNonIndexed()
  const position = geometry.getAttribute('position')
  const colours = new Float32Array(position.count * 3)
  const colour = new Color()
  for (let t = 0; t < position.count; t += 3) {
    const y = (position.getY(t) + position.getY(t + 1) + position.getY(t + 2)) / 3
    const angle = Math.acos(Math.min(1, Math.max(-1, y / radius)))
    const row = Math.min(rows.length - 1, Math.floor(angle / (Math.PI / rows.length)))
    colour.set(palette[rows[row]!])
    for (let k = 0; k < 3; k++) colours.set([colour.r, colour.g, colour.b], (t + k) * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3))
  return geometry
}

/** Builds the placeholders for this camera and stage; `clearSky` frees them on the next layout. */
export function buildSky(
  group: Group,
  camera: PerspectiveCamera,
  layoutName: LayoutName,
  width: number,
  height: number,
) {
  clearSky(group)
  // The materials made here (not the shared ones), freed by `clearSky`.
  const own = new Set<Material>()
  group.userData.own = own
  const spots = SKY[layoutName]
  const depth = DEPTH.farStars * 0.9
  const span = halfWidth(camera, depth) * 2
  const px = span / width
  // The ink outline at this depth: its own copy, freed with the layout.
  const ink = outlineMaterial(1).clone()
  ink.uniforms.thickness!.value = PX.outline * px
  ink.userData.shared = false
  own.add(ink)
  const line = new LineBasicMaterial({
    color: new Color(palette.cream),
    transparent: true,
    opacity: LINE_OPACITY,
    depthWrite: false,
  })
  own.add(line)
  const outlined = (geometry: BufferGeometry, material: Material) => {
    const mesh = new Mesh(geometry, material)
    mesh.add(new Mesh(hull(geometry), ink))
    return mesh
  }

  const figure = (shape: readonly (readonly [number, number])[], [cx, cy, w]: Spot) => {
    const points = shape.map(([x, y]) =>
      at(camera, depth, cx - w / 2 + x * w, cy - w / 4 + ((y * w * width) / height) * 0.5),
    )
    const segments: Vector3[] = []
    for (let i = 0; i < points.length - 1; i++) segments.push(points[i]!, points[i + 1]!)
    group.add(new LineSegments(new BufferGeometry().setFromPoints(segments), line))
    const star = new CircleGeometry(PX.star * px, 12)
    for (const point of points) {
      const dot = new Mesh(star, flat(palette.cream))
      dot.position.copy(point)
      group.add(dot)
    }
  }
  figure(DIPPER, spots.dipper)
  figure(W, spots.w)

  const banded = new MeshToonMaterial({ vertexColors: true, gradientMap: toonRamp() })
  own.add(banded)

  // 1 · ringed: teal bands with orange and sun rings, inked at their edges.
  {
    const [x, y, size] = spots.ringed
    const r = size * span
    const planet = new Group()
    at(camera, depth, x, y, planet.position)
    const body = outlined(bandedSphere(r, RINGED), banded)
    body.rotation.z = 0.12
    const tilt = new Group()
    tilt.rotation.set(-Math.PI / 2 + 0.42, 0, 0.18)
    tilt.add(
      new Mesh(new RingGeometry(r * 1.34, r * 1.6, 96), toon(palette.orange, DoubleSide)),
      new Mesh(new RingGeometry(r * 1.64, r * 1.88, 96), toon(palette.sun, DoubleSide)),
    )
    for (const k of [1.34, 1.6, 1.64, 1.88]) {
      const w = PX.ring * px
      tilt.add(
        new Mesh(new RingGeometry(r * k - w / 2, r * k + w / 2, 96), flat(palette.ink, DoubleSide)),
      )
    }
    planet.add(body, tilt)
    group.add(planet)
  }

  // 2 · red, with orange-ink craters.
  {
    const [x, y, size] = spots.red
    const r = size * span
    const planet = outlined(new SphereGeometry(r, 32, 20), toon(palette.red))
    at(camera, depth, x, y, planet.position)
    for (const [u, v, k] of CRATERS) {
      const crater = new Mesh(new CircleGeometry(r * k, 20), flat(palette.orangeInk))
      crater.position.set(u * r, v * r, Math.sqrt(Math.max(0, 1 - u * u - v * v)) * r * 1.01)
      crater.lookAt(crater.position.clone().multiplyScalar(2))
      planet.add(crater)
    }
    group.add(planet)
  }

  // 3 · small orange, with sun bands.
  {
    const [x, y, size] = spots.orange
    const planet = outlined(bandedSphere(size * span, ORANGE), banded)
    planet.rotation.z = -0.25
    at(camera, depth, x, y, planet.position)
    group.add(planet)
  }
}

/** Frees what `buildSky` made: its geometries and its own materials (the shared ones stay). */
export function clearSky(group: Group) {
  group.traverse((object) => {
    if (object instanceof Mesh || object instanceof LineSegments)
      (object.geometry as BufferGeometry).dispose()
  })
  for (const material of (group.userData.own as Set<Material> | undefined) ?? []) material.dispose()
  group.userData.own = undefined
  group.clear()
}
