// The sun (About): poster bands, an ink hull and a cut-paper corona that face the camera, so the
// stripes always sit on the lower half of the disc (the flight study).
import { DoubleSide, Group, Mesh, RingGeometry, SphereGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { flat, track } from '../materials/toon.ts'
import { outlineMaterial } from '../materials/outline.ts'
import { banded, flatColours } from './build.ts'
import type { Body } from './body.ts'
import { LAYOUT } from './layout.ts'

export function createSun(): Body {
  const r = LAYOUT.sun.radius
  /** The corona's rings were drawn for a sun of radius 3. */
  const k = r / 3
  const group = new Group()
  group.name = 'body:sun'
  const sun = new Mesh(
    banded(r, 'sun', [
      [15, 16, 'ink'],
      [18, 19, 'ink'],
      [21, 22, 'ink'],
      [16, 18, 'orange'],
      [19, 21, 'orange'],
      [22, 28, 'orange'],
    ]),
    flatColours(),
  )
  sun.add(new Mesh(track(new SphereGeometry(r, 40, 28)), outlineMaterial(0.09 * k)))
  const corona = new Group()
  // It ends where its ink edges begin: overlapping in one plane, they would flicker.
  corona.add(
    new Mesh(track(new RingGeometry(3.47 * k, 3.93 * k, 72)), flat(palette.orange, DoubleSide)),
  )
  corona.add(
    new Mesh(track(new RingGeometry(4.25 * k, 4.45 * k, 72)), flat(palette.sun, DoubleSide)),
  )
  const a = new RingGeometry(3.4 * k, 3.47 * k, 72)
  const b = new RingGeometry(3.93 * k, 4.0 * k, 72)
  corona.add(new Mesh(track(mergeGeometries([a, b])), flat(palette.ink, DoubleSide)))
  a.dispose()
  b.dispose()
  group.add(sun, corona)
  return {
    object: group,
    tick: ({ camera, swell }) => {
      group.scale.setScalar(swell.get('/about') ?? 1)
      corona.quaternion.copy(camera.quaternion)
      sun.quaternion.copy(camera.quaternion)
    },
  }
}
