// The ship: the V2 retro rocket from the flight study (D-074 flies it). The body is baked into one
// mesh per colour plus one hull; two windows, so one faces up whichever way it banks. The nose
// points along −z, so heading 0 faces −z (data-model.md › Flight state).
import {
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  Shape,
  TorusGeometry,
  Vector2,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { FIN, FIN_THICK, HULL, SHIP_SCALE } from '../logic/ship-pose.ts'
import { flat, track } from '../materials/toon.ts'
import { bare, merged } from './build.ts'

/** The exhaust leaves from just behind the nozzle, in ship units. */
export const NOZZLE = 1.9

export interface Ship {
  /** Placed and turned on the plane; named `ship` for the browser tests (research R10). */
  object: Group
  /** Rolls into turns. */
  roll: Group
  /** Scaled with thrust. */
  flame: Group
}

export function createShip(): Ship {
  const rocket = new Group()
  rocket.add(
    bare(
      new LatheGeometry(
        HULL.map(([x, y]) => new Vector2(x, y)),
        28,
      ),
      'cream',
    ),
  )
  const fin = new Shape(FIN.map(([x, y]) => new Vector2(x, y)))
  fin.closePath()
  for (let i = 0; i < 3; i++) {
    const finGeometry = new ExtrudeGeometry(fin, { depth: FIN_THICK, bevelEnabled: false })
    finGeometry.translate(0, 0, -FIN_THICK / 2)
    const f = bare(finGeometry, 'red')
    f.rotation.y = (i * Math.PI * 2) / 3 + Math.PI / 2
    rocket.add(f)
  }
  for (const [k, z] of [0.47, -0.47].entries()) {
    const window = bare(new CylinderGeometry(0.17, 0.17, 0.08, 24), 'teal')
    window.rotation.x = Math.PI / 2
    window.position.set(0, 0.55, z)
    const rim = bare(new TorusGeometry(0.18, 0.035, 8, 24), 'cream')
    rim.position.set(0, 0.55, z + (k ? -0.03 : 0.03))
    rocket.add(window, rim)
  }
  const body = merged(rocket, 0.05)
  body.rotation.x = -Math.PI / 2

  // The flame: two cones baked into one mesh per colour (research R8).
  const outer = new ConeGeometry(0.32, 1.1, 18)
  outer.rotateX(Math.PI / 2)
  outer.translate(0, 0, 0.55)
  const inner = new ConeGeometry(0.17, 0.7, 14)
  inner.rotateX(Math.PI / 2)
  inner.translate(0, 0, 0.38)
  const flame = new Group()
  flame.position.z = 1.5
  flame.add(new Mesh(track(mergeGeometries([outer])), flat(palette.orange)))
  flame.add(new Mesh(track(mergeGeometries([inner])), flat(palette.sun)))
  outer.dispose()
  inner.dispose()

  const roll = new Group()
  roll.add(body, flame)
  const ship = new Group()
  ship.name = 'ship'
  ship.add(roll)
  ship.scale.setScalar(SHIP_SCALE)
  return { object: ship, roll, flame }
}
