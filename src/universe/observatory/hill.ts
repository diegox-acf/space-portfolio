// H1 (D-055): the dark silhouette hill lit along its edge by the disk, and the observatory with
// H3's orange door and sun windows, its telescope (a refractor, D-068) aimed at the black hole on
// screen. Beside it the antennas (D-063): a radio mast with a red light, and a radio dish aimed at
// the black hole. The building itself stays as built. Parts that share a material are merged into
// one mesh.
import {
  BackSide,
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
  type DirectionalLight,
  type Material,
  type PerspectiveCamera,
  type BufferGeometry,
  type ShaderMaterial,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { hullOf, outlineMaterial } from '../materials/outline.ts'
import { rimMaterial } from '../materials/rim.ts'
import { flat, shared, toon } from '../materials/toon.ts'
import { DEPTH, halfHeight, halfWidth, type Layout } from './layout.ts'

/** The telescope's resting turn, for the slow sway, and what lights up when it is pointed at. */
export interface Telescope {
  rest: Quaternion
  object: Group
  /** The building's lit edge. */
  body: ShaderMaterial
  /** What the open slit shows. */
  inside: MeshBasicMaterial
}

/** The telescope's front end and its foot in the dome, along its own tube. */
export const LENS_AT = 1.67

const Y = new Vector3(0, 1, 0)

function hill(
  group: Group,
  camera: PerspectiveCamera,
  cx: number,
  ridge: number,
  widthK: number,
  material: Material,
) {
  const depth = DEPTH.hill
  const hh = halfHeight(camera, depth)
  const hw = halfWidth(camera, depth)
  const yTop = (0.5 - ridge) * 2 * hh
  const ry = Math.max(1.6, yTop + hh * 1.15 + 0.4)
  const rx = widthK * hw
  const rz = Math.max(2.5, depth * 0.2)
  const geometry = new SphereGeometry(1, 96, 20, 0, Math.PI * 2, 0, Math.PI / 2)
  geometry.scale(rx, ry, rz)
  const mesh = new Mesh(geometry, material)
  mesh.position.set((cx - 0.5) * 2 * hw, yTop - ry, -depth)
  group.add(mesh)
  // The height of the ridge at x, to stand the observatory on it.
  return (x: number) =>
    yTop - ry + ry * Math.sqrt(Math.max(0, 1 - ((x - mesh.position.x) / rx) ** 2))
}

function observatory(body: ShaderMaterial) {
  const g = new Group()
  const base = new Mesh(new CylinderGeometry(0.82, 0.88, 0.7, 32), body)
  base.position.y = 0.3
  g.add(base)
  const domeY = 0.65
  const slit = 0.42
  const dome = new Mesh(
    new SphereGeometry(0.84, 40, 16, Math.PI / 2 + slit / 2, Math.PI * 2 - slit, 0, Math.PI / 2),
    body,
  )
  dome.position.y = domeY
  g.add(dome)
  // Its own material: it lights up when somebody points at the observatory.
  const glow = new MeshBasicMaterial({ color: palette.hill, side: BackSide })
  glow.userData.own = true
  const inside = new Mesh(new SphereGeometry(0.8, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), glow)
  inside.position.y = domeY
  g.add(inside)
  const door = new Mesh(new BoxGeometry(0.3, 0.44, 0.08), flat(palette.orangeInk))
  door.position.set(0, 0.2, 0.86)
  g.add(door)
  for (const x of [-0.5, 0.5]) {
    const window = new Mesh(new BoxGeometry(0.16, 0.16, 0.06), flat(palette.sun))
    window.position.set(x, 0.38, 0.74)
    window.rotation.y = x * 0.7
    g.add(window)
  }
  const scope = new Group()
  scope.position.y = domeY + 0.1
  g.add(scope)
  scope.add(...refractor())
  g.add(mast())
  return { g, dome, scope, glow }
}

/** Geometries placed in one space, merged into one (one draw call). */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const geometry = mergeGeometries(parts.map((part) => part.toNonIndexed()))
  for (const part of parts) part.dispose()
  return geometry
}

/**
 * D-068: the telescope as a refractor, along the scope group's +y (it points at the black hole): a
 * `sun` tube with a wider dew shield at the front, `orangeInk` lips and cradle rings, an `ink`
 * focuser and an `orangeInk` eyepiece at the back. It sits a little out of the dome so its front
 * half shows. One mesh per colour.
 */
function refractor() {
  const OUT = 0.25
  const part = (r0: number, r1: number, length: number, y: number) =>
    new CylinderGeometry(r0, r1, length, 20).translate(0, y + OUT, 0)
  const body = merged([part(0.13, 0.13, 1.2, 0.5), part(0.175, 0.175, 0.34, 1.25)])
  const trim = merged([
    part(0.182, 0.182, 0.05, 1.08),
    part(0.182, 0.182, 0.05, 1.42),
    part(0.15, 0.15, 0.07, 0.2),
    part(0.15, 0.15, 0.07, 0.72),
    part(0.045, 0.045, 0.16, -0.34),
  ])
  return [
    new Mesh(body, flat(palette.sun)),
    new Mesh(trim, flat(palette.orangeInk)),
    new Mesh(part(0.07, 0.09, 0.2, -0.18), flat(palette.ink)),
  ]
}

/** D-063: a radio mast beside the dome, two cross-arms, a red light on top (observatory space). */
function mast() {
  const g = new Group()
  const pole = new CylinderGeometry(0.022, 0.03, 1.75, 8).translate(-1.2, 0.82, -0.1)
  const arms = [1.25, 1.5].map((y, i) =>
    new BoxGeometry(0.36 - i * 0.12, 0.025, 0.025).translate(-1.2, y, -0.1),
  )
  g.add(new Mesh(merged([pole, ...arms]), flat(palette.hill)))
  const light = new Mesh(new SphereGeometry(0.05, 10, 8), flat(palette.red))
  light.position.set(-1.2, 1.72, -0.1)
  g.add(light)
  return g
}

/** The dish's bowl, shared across layouts so its ink hull is made once. */
const bowlGeometry = () =>
  shared('dish-bowl', () => {
    const bowl = new SphereGeometry(0.78, 36, 8, 0, Math.PI * 2, 0, 0.62)
    bowl.userData.shared = true
    return bowl
  })

/**
 * D-063: a radio dish on a hill-coloured pedestal, its `cream` bowl inked, three tripod legs and a
 * `sun` feed at the focus. The head turns to aim at the black hole.
 */
function dish() {
  const g = new Group()
  g.add(
    new Mesh(new CylinderGeometry(0.07, 0.14, 0.9, 12).translate(0, 0.4, 0), flat(palette.hill)),
  )
  const head = new Group()
  head.position.y = 0.9
  g.add(head)
  const geometry = bowlGeometry()
  const bowl = new Mesh(geometry, toon(palette.cream, DoubleSide))
  bowl.add(new Mesh(hullOf(geometry), outlineMaterial(0.045)))
  // Upside down, so it opens towards the head's +y.
  bowl.rotation.x = Math.PI
  bowl.position.y = 0.78
  head.add(bowl)
  const rim = 0.78 * Math.sin(0.62)
  const lip = 0.78 - 0.78 * Math.cos(0.62)
  const focus = 0.5
  const to = new Vector3(0, focus, 0)
  const legs = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2
    const from = new Vector3(Math.cos(a) * rim * 0.9, lip, Math.sin(a) * rim * 0.9)
    const leg = new CylinderGeometry(0.012, 0.012, from.distanceTo(to), 6)
    const turn = new Quaternion().setFromUnitVectors(Y, to.clone().sub(from).normalize())
    leg.applyQuaternion(turn)
    const middle = from.clone().add(to).multiplyScalar(0.5)
    return leg.translate(middle.x, middle.y, middle.z)
  })
  head.add(new Mesh(merged(legs), flat(palette.hill)))
  const feed = new Mesh(new CylinderGeometry(0.05, 0.05, 0.12, 10), flat(palette.sun))
  feed.position.y = focus
  head.add(feed)
  return { g, head }
}

/**
 * Replaces the hills and the observatory in `group` (they depend on the screen's shape), aims the
 * telescope and the key light at the black hole, and returns the telescope for its sway.
 */
export function buildNear(
  group: Group,
  camera: PerspectiveCamera,
  layout: Layout,
  blackHole: Vector3,
  key: DirectionalLight,
): Telescope {
  clearNear(group)
  const hw = halfWidth(camera, DEPTH.hill)
  const obsX = (layout.observatory - 0.5) * 2 * hw
  const ground = rimMaterial(palette.hill, palette.orange, 0.2)
  const body = rimMaterial(palette.hill, palette.orange, 0.34)
  hill(group, camera, 0.16, layout.ridge + 0.04, 0.85, ground)
  const surface = hill(group, camera, layout.observatory - 0.1, layout.ridge, 1.3, ground)
  const o = observatory(body)
  const k = (layout.dome * 2 * hw) / 1.68
  o.g.scale.setScalar(k)
  o.g.position.set(obsX, surface(obsX) - 0.06 * k, -DEPTH.hill + 0.4)
  group.add(o.g)
  // The telescope looks at where the black hole is on screen; the dome's slit turns to it.
  const onScreen = blackHole.clone().multiplyScalar(-o.g.position.z / -blackHole.z)
  const dir = onScreen.sub(o.g.position).normalize()
  o.scope.quaternion.setFromUnitVectors(Y, dir)
  o.dome.rotation.y = Math.atan2(dir.x, dir.z)
  // The dish stands on the ridge left of the observatory and looks at the black hole too.
  const d = dish()
  d.g.scale.setScalar(k * 0.95)
  const dishX = obsX - 2.3 * k
  d.g.position.set(dishX, surface(dishX) - 0.1 * k, -DEPTH.hill + 0.7)
  group.add(d.g)
  const aim = blackHole.clone().multiplyScalar(-d.g.position.z / -blackHole.z)
  d.head.quaternion.setFromUnitVectors(Y, aim.sub(d.g.position).normalize())
  key.position.copy(o.g.position).addScaledVector(dir, 10)
  key.position.z += 9
  key.target.position.copy(o.g.position)
  for (const m of [ground, body]) (m.uniforms.L!.value as Vector3).copy(dir)
  return { rest: o.scope.quaternion.clone(), object: o.scope, body, inside: o.glow }
}

/** Frees the hills and observatory: their geometry and rim materials are rebuilt per layout. */
export function clearNear(group: Group) {
  const materials = new Set<Material>()
  group.traverse((object) => {
    if (object instanceof Mesh) {
      // The dish's bowl, its hull and the ink outline are shared across layouts; the scene's
      // unmount frees them.
      const geometry = object.geometry as BufferGeometry
      if (!geometry.userData.shared) geometry.dispose()
      const material = object.material as Material
      const own = (material as ShaderMaterial).isShaderMaterial || material.userData.own
      if (own && !material.userData.shared) materials.add(material)
    }
  })
  for (const material of materials) material.dispose()
  group.clear()
}
