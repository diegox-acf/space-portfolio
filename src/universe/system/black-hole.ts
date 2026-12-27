// The black hole (/dev/null) in the System: the hero's own (D-053), its disk flat on the flight plane
// as in the /dev/null study. Far beyond the solar system it is a landmark; beside it, it fills the
// sky (feature 006, D-119).
import { type PerspectiveCamera, Vector3 } from 'three'
import {
  aimDisk,
  createBlackHole as createModel,
  type BlackHole,
} from '../observatory/black-hole.ts'
import { orientLens } from '../shaders/lens.ts'
import { HOLE } from '../logic/area.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

/** Seconds of flow in the disk per second. */
const FLOW = 1
/** The half behind the hole stands up while the disk is seen this edge-on, and lies flat above it. */
const FLAT = { from: 0.22, to: 0.62 }
const UP = new Vector3(0, 1, 0)
const Z = new Vector3(0, 0, 1)

const _camera = new Vector3()

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function createBlackHole(): Body & { model: BlackHole } {
  const model = createModel()
  const { group, tilt, diskShader, lensShader } = model
  group.name = 'body:black-hole'
  tilt.quaternion.setFromUnitVectors(Z, UP)
  group.position.set(HOLE.x, HOLE.y, HOLE.z)
  return {
    object: group,
    model,
    tick: ({ dt, reduced, camera, swell, area }) => {
      const hole = area === 'void' ? LAYOUT.void.hole : LAYOUT.blackHole.hole
      group.scale.setScalar((hole / model.hole) * (swell.get('/dev/null') ?? 1))
      const flow = reduced ? 0 : dt * FLOW
      diskShader.uniforms.t!.value -= flow
      lensShader.uniforms.t!.value -= flow
      group.updateWorldMatrix(true, true)
      orientLens(model.lens, model.disk, model.body, camera, lensShader)
      aimDisk(model, camera as PerspectiveCamera)
      group.getWorldPosition(_camera).sub(camera.position).normalize()
      diskShader.uniforms.bend!.value = 1 - smooth(FLAT.from, FLAT.to, Math.abs(_camera.y))
    },
  }
}
