// The Observatory scene (world-3d.md, D-053, D-055, D-071): sky stars and placeholders, black
// hole E, the hill and the observatory, the rock. Plain three objects; the frame driver updates
// them each frame.
import {
  AmbientLight,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  Quaternion,
  Vector3,
  type PerspectiveCamera,
} from 'three'
import type { RunningTier } from '../../state/universe-types.ts'
import { disposeMaterials } from '../materials/toon.ts'
import { orientLens } from '../shaders/lens.ts'
import { aimDisk, createBlackHole, placeBlackHole } from './black-hole.ts'
import { buildNear, clearNear, type Telescope } from './hill.ts'
import { DEPTH, LAYOUT, at, halfHeight, layoutFor, type LayoutName } from './layout.ts'
import { createRock } from './rock.ts'
import { buildSky, clearSky } from './sky.ts'
import { buildStars, clearPoints } from './stars.ts'

const WHITE = new Color(1, 1, 1)
/** The telescope's slow sway, in radians and radians per second (the study's). */
const SWAY = { angle: 0.04, speed: 0.35 }

const _sway = new Quaternion()
const _axis = new Vector3(0, 0, 1)

export type Observatory = ReturnType<typeof createObservatory>

export function createObservatory(startTier: RunningTier) {
  let tier = startTier
  const root = new Group()
  const key = new DirectionalLight(WHITE, 2.1)
  const blackHole = createBlackHole()
  const near = new Group()
  const stars = new Group()
  const sky = new Group()
  const rock = createRock()
  root.add(new AmbientLight(WHITE, 0.5), key, key.target, blackHole.group, near, stars, sky, rock)
  let telescope: Telescope | null = null
  let layoutName: LayoutName = 'laptop'

  /** The size and pixel ratio of the last layout. */
  const laid = { width: 0, height: 0, dpr: 0 }

  return {
    root,
    blackHole,
    rock,
    get layoutName() {
      return layoutName
    },

    /** A lower tier: fewer stars from the next `layout()`. */
    /** A lower tier: only the stars change (fewer of them), in place. */
    setTier(next: RunningTier, camera: PerspectiveCamera) {
      tier = next
      buildStars(stars, camera, tier, laid.dpr || 1)
    },

    /** Places everything for this camera and stage size (on mount and resize). The same size with a
     *  new pixel ratio only rebuilds the stars, whose point size follows it. */
    layout(camera: PerspectiveCamera, width: number, height: number, dpr = 1) {
      const resized = width !== laid.width || height !== laid.height
      if (!resized && dpr === laid.dpr) return
      laid.width = width
      laid.height = height
      laid.dpr = dpr
      if (resized) {
        layoutName = layoutFor(width)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
      }
      buildStars(stars, camera, tier, dpr)
      if (!resized) return
      const layout = LAYOUT[layoutName]
      placeBlackHole(blackHole, camera, layout)
      buildSky(sky, camera, layoutName, width, height)
      telescope = buildNear(near, camera, layout, blackHole.group.position, key)
    },

    /** Per-frame updates: the disk's flow, the lens, the telescope's sway, the flare. */
    frame(camera: PerspectiveCamera, now: number, spin: number, flare: boolean, sway: boolean) {
      const { diskShader, lensShader } = blackHole
      diskShader.uniforms.t!.value += spin
      lensShader.uniforms.t!.value += spin
      diskShader.uniforms.flare!.value = lensShader.uniforms.flare!.value = flare ? 1 : 0
      orientLens(blackHole.lens, blackHole.disk, blackHole.body, camera, lensShader)
      aimDisk(blackHole, camera)
      if (telescope && sway) {
        const angle = Math.sin((now / 1000) * SWAY.speed) * SWAY.angle
        telescope.object.quaternion
          .copy(telescope.rest)
          .multiply(_sway.setFromAxisAngle(_axis, angle))
      }
    },

    /** Shows the rock at screen point (x, y) of a `width` × `height` stage, `radius` px wide. */
    placeRock(
      camera: PerspectiveCamera,
      show: boolean,
      x: number,
      y: number,
      radius: number,
      width: number,
      height: number,
      t: number,
    ) {
      rock.visible = show
      if (!show) return
      // In camera space: the rock stays on its screen point whatever the nudge and the yaw, so it
      // lands on the letters, which the name layer moves itself.
      at(camera, DEPTH.name, x / width, y / height, rock.position).applyMatrix4(camera.matrixWorld)
      rock.scale.setScalar((radius * 2 * halfHeight(camera, DEPTH.name)) / height)
      rock.rotation.set(t * 2.6, t * 1.9, t * 0.7)
    },

    dispose() {
      clearNear(near)
      clearPoints(stars)
      clearSky(sky)
      root.traverse((object) => {
        if (object instanceof Mesh) object.geometry.dispose()
      })
      root.clear()
      disposeMaterials()
    },
  }
}
