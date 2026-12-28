import { Mesh, PerspectiveCamera, Vector3, type MeshBasicMaterial } from 'three'
import { describe, expect, test } from 'vitest'
import type { CameraView } from '../../src/state/journey-storage.ts'
import { createCameraRig, snapCamera } from '../../src/universe/logic/cameras.ts'
import { shipPose, type ShipPose } from '../../src/universe/logic/ship-pose.ts'
import { createShip } from '../../src/universe/system/ship.ts'
import { palette } from '../../tokens/generated/tokens.ts'

// Feature 008, data-model.md › Ship pose; research R7, R8; SC-007. Against the real model, seen by
// the real camera.
const VIEWS: CameraView[] = ['top', 'chase', 'high']
const HEADINGS = [0, 1.3, Math.PI - 0.07, -2.2]
const SIZES = [
  [1280, 720],
  [1440, 810],
  [1920, 1080],
  [1024, 768],
  [800, 900],
] as const

/** The model's own corners on the screen: its hull, and its two side fins. */
function drawn(view: CameraView, heading: number, width: number, height: number) {
  const ship = createShip()
  const flight = { x: 31, z: -12, heading, speed: 0 }
  ship.object.position.set(flight.x, 0, flight.z)
  ship.object.rotation.y = heading
  ship.object.updateMatrixWorld(true)
  const rig = createCameraRig()
  snapCamera(rig, view, flight)
  const camera = new PerspectiveCamera(rig.fov, width / height, 0.1, 600)
  camera.position.set(rig.px, rig.py, rig.pz)
  camera.lookAt(rig.lx, rig.ly, rig.lz)
  camera.updateMatrixWorld(true)
  const at = (point: Vector3) => {
    point.project(camera)
    return { x: ((point.x + 1) / 2) * width, y: ((1 - point.y) / 2) * height }
  }
  const corners = (colour: string, keep: (local: Vector3) => boolean) => {
    const found: { x: number; y: number }[] = []
    ship.object.traverse((node) => {
      if (!(node instanceof Mesh)) return
      const paint = (node.material as MeshBasicMaterial).color
      if (!paint || `#${paint.getHexString()}` !== colour.toLowerCase()) return
      const places = node.geometry.getAttribute('position')
      for (let i = 0; i < places.count; i++) {
        const local = new Vector3().fromBufferAttribute(places, i)
        // The body lies along −z in the ship.
        const inShip = local.clone().applyMatrix4(node.matrix)
        const roll = node.parent!.matrix
        if (keep(inShip.applyMatrix4(roll))) found.push(at(node.localToWorld(local)))
      }
    })
    return found
  }
  const tail = at(ship.object.localToWorld(new Vector3(0, 0, 1.5)))
  const nose = at(ship.object.localToWorld(new Vector3(0, 0, -1.72)))
  const angle = Math.atan2(nose.y - tail.y, nose.x - tail.x)
  // The window rims stand out of the hull, at its sides from here to there.
  const hull = corners(palette.cream, ({ x, y }) => Math.hypot(x, y) < 0.53)
  const fins = corners(palette.red, ({ y }) => y > 0)
  expect(hull.length).toBeGreaterThan(100)
  expect(fins.length).toBeGreaterThan(10)
  const along = ({ x, y }: { x: number; y: number }) => x * Math.cos(angle) + y * Math.sin(angle)
  const across = ({ x, y }: { x: number; y: number }) => y * Math.cos(angle) - x * Math.sin(angle)
  const front = Math.max(...hull.map(along))
  return {
    angle: (angle * 180) / Math.PI,
    front,
    back: Math.min(...hull.map(along), ...fins.map(along)),
    axis: across(nose),
    span: Math.max(...fins.map(across)) - Math.min(...fins.map(across)),
    along,
    across,
  }
}
const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

describe('shipPose', () => {
  const cases = VIEWS.flatMap((view) =>
    HEADINGS.flatMap((heading) => SIZES.map((size) => [view, heading, ...size] as const)),
  )
  test.each(cases)('%s, heading %f, at %i by %i', (view, heading, width, height) => {
    const pose: ShipPose = shipPose(view, heading, width, height)
    const real = drawn(view, heading, width, height)
    expect(apart(pose.angle, real.angle)).toBeLessThan(3)
    expect(Math.abs(real.along(pose) - real.front)).toBeLessThan(4)
    expect(Math.abs(real.across(pose) - real.axis)).toBeLessThan(4)
    expect(Math.abs(pose.length - (real.front - real.back))).toBeLessThan(4)
    expect(Math.abs(pose.span - real.span)).toBeLessThan(4)
  })

  test('the chase views always show it from behind, facing up', () => {
    for (const view of ['chase', 'high'] as const)
      for (const heading of HEADINGS)
        expect(apart(shipPose(view, heading, 1280, 800).angle, -90)).toBeLessThan(0.01)
  })

  test('as measured on the site (research R7), from above it turns with its heading', () => {
    const high = shipPose('high', 0, 1280, 720)
    expect(high.x).toBeCloseTo(640, 0)
    expect(Math.abs(high.y - 413)).toBeLessThan(4)
    const chase = shipPose('chase', 0, 1280, 720)
    expect(Math.abs(chase.y - 442)).toBeLessThan(4)
    expect(apart(shipPose('top', 0, 1280, 720).angle, -90)).toBeLessThan(0.01)
    expect(apart(shipPose('top', Math.PI, 1280, 720).angle, 90)).toBeLessThan(0.01)
  })
})
