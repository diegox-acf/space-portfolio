// Black hole E (D-053): the void, the disk tilted so the camera sees it from just above (the
// hump stays on top), and the lensed card. Sizes are the study's, in disk units.
import {
  Group,
  Mesh,
  PlaneGeometry,
  RingGeometry,
  SphereGeometry,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'
import { flat, track } from '../materials/toon.ts'
import { diskMaterial } from '../shaders/disk.ts'
import { lensMaterial } from '../shaders/lens.ts'
import { DEPTH, at, halfWidth, type Layout } from './layout.ts'

const BODY = 0.8
const INNER = 1.1
const OUTER = 4.7

export type BlackHole = ReturnType<typeof createBlackHole>

export function createBlackHole() {
  const group = new Group()
  const body = new Group()
  body.scale.setScalar(BODY)
  group.add(body)
  body.add(new Mesh(track(new SphereGeometry(1, 48, 32)), flat(palette.void)))
  const diskShader = diskMaterial({ inner: INNER, outer: OUTER, edges: [1.9, 2.8, 3.75] })
  const disk = new Mesh(track(new RingGeometry(INNER, OUTER, 240, 10)), diskShader)
  const tilt = new Group()
  tilt.add(disk)
  body.add(tilt)
  const lensShader = lensMaterial()
  const lens = new Mesh(track(new PlaneGeometry(10, 10)), lensShader)
  body.add(lens)
  return {
    group,
    body,
    disk,
    tilt,
    lens,
    diskShader,
    lensShader,
    /** The disk's outer radius and the hole's radius, in group units. */
    outer: OUTER * BODY,
    hole: BODY,
  }
}

const _up = new Vector3()
const _toCamera = new Vector3()
const _normal = new Vector3()
const Z = new Vector3(0, 0, 1)

/** Puts the black hole where the layout wants it on screen, sized and tilted. */
export function placeBlackHole(bh: BlackHole, camera: PerspectiveCamera, layout: Layout) {
  const p = at(camera, DEPTH.blackHole, layout.blackHole[0], layout.blackHole[1], bh.group.position)
  bh.group.scale.setScalar((layout.disk * halfWidth(camera, DEPTH.blackHole)) / bh.outer)
  // The camera sees the disk from just above, so the hump stays on top.
  _toCamera.copy(p).negate().normalize()
  _up.set(0, 1, 0)
  _normal
    .copy(_up)
    .addScaledVector(_toCamera, -_up.dot(_toCamera))
    .normalize()
    .addScaledVector(_toCamera, 0.15)
    .normalize()
  bh.tilt.quaternion.setFromUnitVectors(Z, _normal)
}
