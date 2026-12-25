// Shared builders for the System's objects, ported from the flight study (D-048): toon parts with
// ink hulls, models baked into one mesh per colour plus one hull (few draw calls), and spheres
// coloured per triangle (bands, craters) with no textures. Every geometry and material is tracked,
// so the scene's unmount frees them (disposeMaterials).
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  FrontSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshToonMaterial,
  SphereGeometry,
  Vector3,
  type Material,
  type Object3D,
  type Side,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { shared, toon, toonRamp, track } from '../materials/toon.ts'
import { paintedToon, paintGrid, type Painter } from './paint.ts'

export type Colour = keyof typeof palette

/** A toon material that multiplies per-vertex or per-instance colours (white base). */
export const toonColours = (instanced = false, side: Side = FrontSide) =>
  shared(`toon:colours:${instanced}:${side}`, () =>
    instanced
      ? new MeshToonMaterial({ gradientMap: toonRamp(), side })
      : new MeshToonMaterial({ gradientMap: toonRamp(), vertexColors: true, side }),
  )

/** An unlit material that shows per-vertex colours (the sun stays bright on every side). */
export const flatColours = () =>
  shared('flat:colours', () => new MeshBasicMaterial({ vertexColors: true }))

/** Adds an ink hull to a mesh and returns the mesh. */
export function withHull<T extends Mesh>(mesh: T, thickness: number): T {
  mesh.add(new Mesh(hullOf(mesh.geometry), outlineMaterial(thickness)))
  return mesh
}

/** A toon part in a palette colour, with its ink hull. */
export const part = (geometry: BufferGeometry, colour: Colour, thickness = 0.05) =>
  withHull(new Mesh(track(geometry), toon(palette[colour])), thickness)

/** A toon part for a model that `merged()` bakes: no hull of its own. */
export const bare = (geometry: BufferGeometry, colour: Colour) =>
  new Mesh(track(geometry), toon(palette[colour]))

/** Bakes a group of toon meshes into one mesh per material plus one ink hull. */
export function merged(group: Object3D, thickness: number): Group {
  group.updateMatrixWorld(true)
  const inverse = new Matrix4().copy(group.matrixWorld).invert()
  const byMaterial = new Map<Material, BufferGeometry[]>()
  const all: BufferGeometry[] = []
  const local = new Matrix4()
  group.traverse((object) => {
    if (!(object instanceof Mesh) || Array.isArray(object.material)) return
    const source = object.geometry as BufferGeometry
    const copy = source.index ? source.toNonIndexed() : source.clone()
    for (const name of Object.keys(copy.attributes))
      if (name !== 'position' && name !== 'normal') copy.deleteAttribute(name)
    copy.applyMatrix4(local.multiplyMatrices(inverse, object.matrixWorld))
    const material = object.material as Material
    const list = byMaterial.get(material) ?? []
    list.push(copy)
    byMaterial.set(material, list)
    all.push(copy)
  })
  const out = new Group()
  for (const [material, list] of byMaterial)
    out.add(new Mesh(track(mergeGeometries(list)), material))
  const whole = mergeGeometries(all)
  out.add(new Mesh(hullOf(whole), outlineMaterial(thickness)))
  whole.dispose()
  for (const copy of all) copy.dispose()
  // The parts' own geometries were only templates.
  group.traverse((object) => {
    if (object instanceof Mesh) (object.geometry as BufferGeometry).dispose()
  })
  return out
}

const colour = new Color()

function paint(geometry: BufferGeometry, pick: (normal: Vector3) => string): BufferGeometry {
  const position = geometry.getAttribute('position')
  const colours = new Float32Array(position.count * 3)
  const normal = new Vector3()
  const corner = new Vector3()
  for (let t = 0; t < position.count; t += 3) {
    normal.set(0, 0, 0)
    for (let k = 0; k < 3; k++) normal.add(corner.fromBufferAttribute(position, t + k))
    normal.normalize()
    colour.set(pick(normal))
    for (let k = 0; k < 3; k++) colours.set([colour.r, colour.g, colour.b], (t + k) * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3))
  return geometry
}

export type Band = readonly [from: number, to: number, colour: Colour]

/** A sphere in latitude bands, coloured per triangle. */
export function banded(radius: number, base: Colour, bands: readonly Band[], lat = 28, lon = 40) {
  const sphere = new SphereGeometry(radius, lon, lat)
  const geometry = sphere.toNonIndexed()
  sphere.dispose()
  return track(
    paint(geometry, (n) => {
      const row = Math.floor((Math.acos(Math.max(-1, Math.min(1, n.y))) / Math.PI) * lat)
      let pick: Colour = base
      for (const [from, to, c] of bands) if (row >= from && row < to) pick = c
      return palette[pick]
    }),
  )
}

/** Gives a geometry one colour per vertex, so it can merge with vertex-coloured bodies. */
export function solid(geometry: BufferGeometry, c: Colour): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  if (flat !== geometry) geometry.dispose()
  return paint(flat, () => palette[c])
}

/**
 * Bakes a model of `bare()` parts into one geometry with a colour per vertex, so it takes one draw
 * call however many colours it has, and can be instanced.
 */
export function baked(model: Object3D): BufferGeometry {
  model.updateMatrixWorld(true)
  const inverse = new Matrix4().copy(model.matrixWorld).invert()
  const local = new Matrix4()
  const parts: BufferGeometry[] = []
  model.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const source = object.geometry as BufferGeometry
    const copy = source.index ? source.toNonIndexed() : source.clone()
    for (const name of Object.keys(copy.attributes))
      if (name !== 'position' && name !== 'normal') copy.deleteAttribute(name)
    copy.applyMatrix4(local.multiplyMatrices(inverse, object.matrixWorld))
    const { r, g, b } = (object.material as MeshToonMaterial).color
    const count = copy.getAttribute('position').count
    const colours = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) colours.set([r, g, b], i * 3)
    copy.setAttribute('color', new BufferAttribute(colours, 3))
    parts.push(copy)
  })
  const whole = track(mergeGeometries(parts))
  for (const copy of parts) copy.dispose()
  // The parts' own geometries were only templates.
  model.traverse((object) => {
    if (object instanceof Mesh) (object.geometry as BufferGeometry).dispose()
  })
  return whole
}

/**
 * `count` copies of a geometry and their ink hulls, sharing one set of places. A geometry whose
 * normals are smooth already (a ball) is its own hull.
 */
export function instanced(
  geometry: BufferGeometry,
  material: Material,
  count: number,
  thickness: number,
  smooth = false,
): { mesh: InstancedMesh; hull: InstancedMesh } {
  const mesh = new InstancedMesh(geometry, material, count)
  const hull = new InstancedMesh(
    smooth ? geometry : hullOf(geometry),
    outlineMaterial(thickness),
    count,
  )
  hull.instanceMatrix = mesh.instanceMatrix
  // Their bounds are only measured once, but the copies move.
  mesh.frustumCulled = hull.frustumCulled = false
  return { mesh, hull }
}

/** Sphere detail by size of body: [columns, rows] of the ball and of its hull (research R1). */
const DETAIL = {
  big: [56, 36, 48, 30],
  middle: [48, 32, 40, 24],
  small: [32, 20, 28, 18],
} as const

/** A painted ball with its ink hull. Balls of one detail share their geometry, scaled to size. */
export function paintedBall(
  key: string,
  detail: keyof typeof DETAIL,
  size: number,
  cells: readonly [number, number],
  painter: Painter,
  thickness = 0.05,
): Mesh {
  const [columns, rows, hullColumns, hullRows] = DETAIL[detail]
  const ball = shared(`ball:${detail}`, () => new SphereGeometry(1, columns, rows))
  const rough = shared(`ball-hull:${detail}`, () => new SphereGeometry(1, hullColumns, hullRows))
  const mesh = new Mesh(ball, paintedToon(key, paintGrid(key, cells[0], cells[1], painter)))
  // A ball's normals point straight out: it needs no merged copy.
  mesh.add(new Mesh(rough, outlineMaterial(thickness)))
  mesh.scale.setScalar(size)
  return mesh
}
