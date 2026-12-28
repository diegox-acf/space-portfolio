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
import { skyMotion } from '../../../tokens/generated/sky.ts'
import { palette } from '../../../tokens/generated/tokens.ts'
import { disposeMaterials } from '../materials/toon.ts'
import { orientLens } from '../shaders/lens.ts'
import { aimDisk, createBlackHole, placeBlackHole } from './black-hole.ts'
import { buildNear, clearNear, LENS_AT, type Telescope } from './hill.ts'
import { DEPTH, LAYOUT, at, halfHeight, halfWidth, layoutFor, type LayoutName } from './layout.ts'
import { createRock } from './rock.ts'
import { buildSky, clearSky } from './sky.ts'
import { buildStars, clearPoints } from './stars.ts'

const WHITE = new Color(1, 1, 1)
/** The telescope's slow sway, in radians and radians per second (the study's). */
const SWAY = { angle: 0.04, speed: 0.35 }

const _sway = new Quaternion()
const _axis = new Vector3(0, 0, 1)
const _point = new Vector3()
const ORANGE = new Color(palette.orange)
const HILL = new Color(palette.hill)
const SUN = new Color(palette.sun)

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
  /** Where the black hole stands on the landing page. */
  const home = new Vector3()

  /** A point of the telescope on the stage, in px. */
  const onStage = (camera: PerspectiveCamera, along: number, out: { x: number; y: number }) => {
    if (!telescope) return false
    telescope.object.updateWorldMatrix(true, false)
    telescope.object.localToWorld(_point.set(0, along, 0)).project(camera)
    const { width, height } = laid
    // The camera may show more at its right edge than the ground is wide (research R7).
    const shown = camera.view?.enabled ? camera.view.width : width
    out.x = ((_point.x + 1) / 2) * shown
    out.y = ((1 - _point.y) / 2) * height
    return true
  }

  return {
    root,
    blackHole,
    rock,
    get layoutName() {
      return layoutName
    },

    /** A lower tier: only the stars change (fewer of them), in place. */
    setTier(next: RunningTier, camera: PerspectiveCamera) {
      tier = next
      buildStars(stars, camera, tier, laid.dpr || 1)
    },

    /** Places everything for this camera and stage size (on mount and resize). The same size with a
     *  new pixel ratio only rebuilds the stars, whose point size follows it. `shown` is how wide the
     *  picture is when that is more than the ground (research R7): it grows at its right edge. */
    layout(camera: PerspectiveCamera, width: number, height: number, dpr = 1, shown = width) {
      // R3F sets the aspect of the whole canvas on every new size.
      camera.aspect = width / height
      if (shown > width) camera.setViewOffset(width, height, 0, 0, shown, height)
      else if (camera.view?.enabled) camera.clearViewOffset()
      else camera.updateProjectionMatrix()
      const resized = width !== laid.width || height !== laid.height
      if (!resized && dpr === laid.dpr) return
      laid.width = width
      laid.height = height
      laid.dpr = dpr
      if (resized) layoutName = layoutFor(width)
      buildStars(stars, camera, tier, dpr)
      if (!resized) return
      const layout = LAYOUT[layoutName]
      placeBlackHole(blackHole, camera, layout)
      home.copy(blackHole.group.position)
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

    /**
     * Slides everything behind the hill to the left by `share` of the stage's width (S5); from
     * `gone` on it isn't drawn. The hill and the observatory stay.
     */
    slide(camera: PerspectiveCamera, share: number, gone: number) {
      const shows = share < gone
      blackHole.group.visible = stars.visible = sky.visible = shows
      if (!shows) return
      const by = (depth: number) => -share * 2 * halfWidth(camera, depth)
      blackHole.group.position.copy(home)
      blackHole.group.position.x += by(DEPTH.blackHole)
      const [far, close] = stars.children
      far?.position.setX(by(DEPTH.farStars))
      close?.position.setX(by(DEPTH.nearStars))
      sky.position.x = by(DEPTH.farStars * 0.9)
    },

    /** The hill sinks by `px` as the visitor looks up. */
    sink(camera: PerspectiveCamera, px: number) {
      const { height } = laid
      near.position.y = height > 0 ? (-px * 2 * halfHeight(camera, DEPTH.hill)) / height : 0
      near.visible = px < height
    },

    /**
     * Somebody points at the observatory: `light` 0 to 1 warms its edge and its open slit, and the
     * tube grows and shrinks from its foot in the dome (FR-002), `time` ms after it began.
     */
    pointedAt(light: number, time: number) {
      if (!telescope) return
      const { breath, breathSize } = skyMotion
      ;(telescope.body.uniforms.rim!.value as Color).copy(ORANGE).lerp(SUN, light)
      telescope.inside.color.copy(HILL).lerp(SUN, light)
      const beat = 0.5 - 0.5 * Math.cos((time / breath) * 2 * Math.PI)
      telescope.object.scale.setScalar(1 + breathSize * light * beat)
    },

    /** The telescope's lens and its foot on the stage, in px; false before the first layout. */
    lensAt: (camera: PerspectiveCamera, out: { x: number; y: number }) =>
      onStage(camera, LENS_AT, out),
    footAt: (camera: PerspectiveCamera, out: { x: number; y: number }) => onStage(camera, 0, out),
    /** The dome's width on the stage, in px. */
    domeWidth: () => LAYOUT[layoutName].dome * laid.width,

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
