// Device tier and connection rules (data-model.md › Device tier, › Capability; research R4, D-059).
// Pure: no browser APIs here, so the plain pages can use it without loading any 3D code.

export type Tier = 'high' | 'medium' | 'low' | 'none'

/** What the device check reports (data-model.md › Capability). */
export interface Capability {
  webgl2: boolean
  /** detect-gpu's tier, 0–3. */
  gpuTier: 0 | 1 | 2 | 3
  isMobile: boolean
  saveData: boolean
  /** Data saver on, or a 2G connection. */
  slow: boolean
  reducedMotion: boolean
  coarsePointer: boolean
}

/** The part of `navigator.connection` the site reads. Safari and Firefox don't have it. */
export interface ConnectionInfo {
  saveData?: boolean
  effectiveType?: string
}

const SLOW_TYPES = new Set(['slow-2g', '2g'])

/** `Capability.saveData` and `Capability.slow`: a missing API counts as not slow. */
export function readConnection(connection: ConnectionInfo | undefined): {
  saveData: boolean
  slow: boolean
} {
  const saveData = connection?.saveData === true
  const slow = saveData || SLOW_TYPES.has(connection?.effectiveType ?? '')
  return { saveData, slow }
}

const ORDER: readonly Tier[] = ['low', 'medium', 'high']
const DESKTOP: Record<1 | 2 | 3, Tier> = { 1: 'low', 2: 'medium', 3: 'high' }

/** One step lower, never below `low`. `none` stays `none`. */
export function dropTier(tier: Tier): Tier {
  if (tier === 'none') return 'none'
  return ORDER[Math.max(0, ORDER.indexOf(tier) - 1)] ?? 'low'
}

/** The tier a visit starts with (research R4). */
export function startTier(capability: Capability): Tier {
  const { webgl2, gpuTier, isMobile, saveData, slow } = capability
  if (!webgl2 || gpuTier === 0) return 'none'
  const tier = isMobile ? 'low' : DESKTOP[gpuTier]
  return saveData || slow ? dropTier(tier) : tier
}

/** Pixels drawn for each point of the screen, at most: a laptop's, by its tier. */
const SHARPNESS: Record<Tier, number> = { high: 2, medium: 1.5, low: 1, none: 1 }

/** One step less sharp, never below one pixel for each point. */
export const lessSharp = (sharpness: number) => (sharpness > 1.5 ? 1.5 : 1)

/**
 * How sharp a visit starts (D-164). A phone draws the fewest things but starts sharp: its screen has
 * three pixels for each point, and one looks coarse. The frame rate takes it back where it must.
 */
export function startSharpness(capability: Capability): number {
  const { isMobile, saveData, slow } = capability
  if (!isMobile) return SHARPNESS[startTier(capability)]
  return saveData || slow ? 1.5 : 2
}

/**
 * Whether a WebGL renderer name is a software renderer (SwiftShader, llvmpipe, softpipe,
 * Microsoft Basic Render, Apple's software renderer, a generic software rasterizer). detect-gpu doesn't know these vendors and falls back to tier 1, but a
 * software renderer can't run the universe smoothly, so it counts as tier 0 (data-model.md ›
 * Capability).
 */
export function isSoftwareRenderer(name: string): boolean {
  return /swiftshader|llvmpipe|softpipe|basic render driver|software (renderer|rasterizer)/i.test(
    name,
  )
}
