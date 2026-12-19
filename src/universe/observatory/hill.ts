// H1 (D-055): the dark silhouette hill lit along its edge by the disk, and the observatory with
// H3's orange door and sun windows, its telescope aimed at the black hole on screen.
import {
  BackSide,
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  Quaternion,
  SphereGeometry,
  Vector3,
  type DirectionalLight,
  type Material,
  type PerspectiveCamera,
  type ShaderMaterial,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { rimMaterial } from '../materials/rim.ts'
import { flat } from '../materials/toon.ts'
import { DEPTH, halfHeight, halfWidth, type Layout } from './layout.ts'

/** The telescope's resting turn, for the slow sway. */
export interface Telescope {
  rest: Quaternion
  object: Group
}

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
  const inside = new Mesh(
    new SphereGeometry(0.8, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    flat(palette.hill, BackSide),
  )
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
  const tube = new Mesh(new CylinderGeometry(0.14, 0.19, 1.5, 20), flat(palette.sun))
  tube.position.y = 0.55
  const band = new Mesh(new CylinderGeometry(0.2, 0.2, 0.12, 20), flat(palette.sun))
  band.position.y = 0.1
  scope.add(tube, band)
  return { g, dome, scope }
}

const Y = new Vector3(0, 1, 0)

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
  key.position.copy(o.g.position).addScaledVector(dir, 10)
  key.position.z += 9
  key.target.position.copy(o.g.position)
  for (const m of [ground, body]) (m.uniforms.L!.value as Vector3).copy(dir)
  return { rest: o.scope.quaternion.clone(), object: o.scope }
}

/** Frees the hills and observatory: their geometry and rim materials are rebuilt per layout. */
export function clearNear(group: Group) {
  const materials = new Set<Material>()
  group.traverse((object) => {
    if (object instanceof Mesh) {
      object.geometry.dispose()
      const material = object.material as Material
      if ((material as ShaderMaterial).isShaderMaterial) materials.add(material)
    }
  })
  for (const material of materials) material.dispose()
  group.clear()
}
