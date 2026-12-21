// Parallax X1 (data-model.md › Parallax; motion.md): what moves the layers, and by how much. Pure,
// so the unit tests pin the numbers; the driver feeds it pointer, tilt and time.
import { motion } from '../../../tokens/generated/tokens.ts'

const { maxX, maxY, tiltDivisor, betaOffset, drift } = motion.parallax

/** An input in −1…1 on both axes: right and down are positive. */
export interface Input {
  x: number
  y: number
}

export const REST: Readonly<Input> = { x: 0, y: 0 }

const clamp1 = (value: number) => Math.max(-1, Math.min(1, value))

/** The pointer's position across a `width` × `height` window. */
export function pointerInput(
  clientX: number,
  clientY: number,
  width: number,
  height: number,
  out: Input = { x: 0, y: 0 },
): Input {
  out.x = clamp1((clientX / Math.max(1, width)) * 2 - 1)
  out.y = clamp1((clientY / Math.max(1, height)) * 2 - 1)
  return out
}

/** Device tilt: gamma ÷ 25 across, (beta − 40) ÷ 25 down, clamped. */
export function tiltInput(gamma: number, beta: number, out: Input = { x: 0, y: 0 }): Input {
  out.x = clamp1(gamma / tiltDivisor)
  out.y = clamp1((beta - betaOffset) / tiltDivisor)
  return out
}

/** A phone without tilt: a slow loop inside the drift amount, at `seconds`. */
export function driftAt(seconds: number, out: Input = { x: 0, y: 0 }): Input {
  const turn = Math.PI * 2 * seconds * 1000
  out.x = drift.amount * Math.sin(turn / drift.periodX)
  out.y = drift.amount * Math.sin(turn / drift.periodY)
  return out
}

/** A layer's offset in px for an input: −input × factor × max. */
export function layerOffset(input: Input, factor: number, out: Input = { x: 0, y: 0 }): Input {
  out.x = -input.x * factor * maxX
  out.y = -input.y * factor * maxY
  return out
}

/**
 * The input in force: nothing under reduced motion; tilt where it reads, else the drift (phones);
 * else the pointer while it is in the window; else rest.
 */
/** The inputs on offer this frame; the driver reuses one object (no allocation per frame). */
export interface InputChoice {
  reduced: boolean
  pointer: Input | null
  tilt: Input | null
  drift: Input | null
}

export function usedInput({ reduced, pointer, tilt, drift: drifting }: InputChoice): Input {
  if (reduced) return REST
  return tilt ?? drifting ?? pointer ?? REST
}
