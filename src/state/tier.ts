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
