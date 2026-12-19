// The device check (data-model.md › Capability; research R4, D-062). Its own small chunk, loaded
// at idle by the universe gate; it never runs when plain view is remembered (FR-021).
import { getGPUTier } from 'detect-gpu'
import { readConnection, type Capability, type ConnectionInfo } from '../state/tier.ts'
import { BENCHMARKS_URL } from './gpu-benchmarks.ts'

const clampTier = (tier: number): Capability['gpuTier'] =>
  tier >= 3 ? 3 : tier <= 0 ? 0 : (Math.round(tier) as 1 | 2)

export async function checkCapability(): Promise<Capability> {
  const media = (query: string) => window.matchMedia(query).matches
  const reducedMotion =
    media('(prefers-reduced-motion: reduce)') ||
    document.documentElement.getAttribute('data-motion') === 'reduce'
  const coarsePointer = media('(pointer: coarse)')
  const connection = (navigator as Navigator & { connection?: ConnectionInfo }).connection
  const { saveData, slow } = readConnection(connection)
  const base = { saveData, slow, reducedMotion, coarsePointer }

  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) return { ...base, webgl2: false, gpuTier: 0, isMobile: false }
  try {
    const result = await getGPUTier({ glContext: gl, benchmarksURL: BENCHMARKS_URL })
    return {
      ...base,
      webgl2: true,
      gpuTier: clampTier(result.tier),
      isMobile: result.isMobile ?? false,
    }
  } finally {
    // Free the probe context at once; the scene makes its own.
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
