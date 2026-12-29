// The camera nudge (motion.md › Parallax X1; data-model.md › Parallax): the input is followed with
// gsap.quickTo (`follow`, `slide`), and one camera move shifts every 3D layer by its depth factor,
// because each layer sits at the hill's depth ÷ its factor (layout.ts). The drag adds a small yaw.
// The tweens run on GSAP's ticker, which only eases the two numbers; the frame driver (research R6)
// still does all the drawing and reads them once per frame.
import { gsap } from 'gsap'
import type { PerspectiveCamera } from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { layerOffset, type Input } from '../logic/parallax.ts'
import { DEPTH, halfHeight } from './layout.ts'

const { maxX, maxY, factor } = motion.parallax
/** Input changes smaller than this (about a pixel of pointer travel) don't restart the tween. */
const EPSILON = 1e-3

export type CameraRig = ReturnType<typeof createCameraRig>

export function createCameraRig() {
  /** The followed input, eased toward the aim; GSAP owns it, the driver reads it. */
  const follow = { x: 0, y: 0 }
  const vars = { duration: motion.duration.follow / 1000, ease: motion.easing.slide.gsap }
  const toX = gsap.quickTo(follow, 'x', vars)
  const toY = gsap.quickTo(follow, 'y', vars)
  let aimX = 0
  let aimY = 0

  return {
    follow,

    /** Points the follow at a new input; a repeat of the same input changes nothing. */
    aim(input: Input) {
      if (Math.abs(input.x - aimX) > EPSILON || (input.x === 0 && aimX !== 0)) toX((aimX = input.x))
      if (Math.abs(input.y - aimY) > EPSILON || (input.y === 0 && aimY !== 0)) toY((aimY = input.y))
    },

    /** At rest at once, with no easing: reduced motion stops every offset (motion.md). */
    rest() {
      gsap.killTweensOf(follow)
      follow.x = follow.y = aimX = aimY = 0
    },

    /**
     * Puts the camera where the followed input and the drag's `yaw` say (once per frame). `depth` is
     * how much of it counts: none of it in the sky, where the hill stands still (D-145).
     */
    apply(camera: PerspectiveCamera, height: number, yaw: number, depth = 1) {
      // Px per world unit at the hill's depth: there a move of maxX px is the full nudge.
      const scale = height / (2 * halfHeight(camera, DEPTH.hill))
      const nudge = depth / scale
      camera.position.set(follow.x * maxX * nudge, -(follow.y * maxY) * nudge, 0)
      camera.rotation.set(0, yaw * depth, 0)
      camera.updateMatrixWorld()
    },

    /** The DOM name layer's offset in px for the followed input (factor 0.6). */
    nameOffset(out: Input): Input {
      return layerOffset(follow, factor.name, out)
    },

    dispose() {
      gsap.killTweensOf(follow)
    },
  }
}
