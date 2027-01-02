import { describe, expect, test } from 'vitest'
import {
  dropTier,
  isSoftwareRenderer,
  lessSharp,
  readConnection,
  startSharpness,
  startTier,
  type Capability,
} from '../../src/state/tier.ts'

// data-model.md › Device tier and › Capability (research R4, D-059).
const laptop: Capability = {
  webgl2: true,
  gpuTier: 2,
  isMobile: false,
  saveData: false,
  slow: false,
  reducedMotion: false,
  coarsePointer: false,
}
const tier = (change: Partial<Capability>) => startTier({ ...laptop, ...change })

describe('start tier (research R4)', () => {
  test('no WebGL2, or detect-gpu tier 0 → none', () => {
    expect(tier({ webgl2: false })).toBe('none')
    expect(tier({ gpuTier: 0 })).toBe('none')
    expect(tier({ gpuTier: 0, isMobile: true })).toBe('none')
  })

  test('phones → low, whatever their GPU tier', () => {
    expect(tier({ isMobile: true, gpuTier: 3 })).toBe('low')
    expect(tier({ isMobile: true, gpuTier: 1 })).toBe('low')
  })

  test('desktop tier 1 / 2 / 3 → low / medium / high', () => {
    expect(tier({ gpuTier: 1 })).toBe('low')
    expect(tier({ gpuTier: 2 })).toBe('medium')
    expect(tier({ gpuTier: 3 })).toBe('high')
  })

  test('data saver or a slow connection → one step lower, never below low (D-059)', () => {
    expect(tier({ gpuTier: 3, saveData: true })).toBe('medium')
    expect(tier({ gpuTier: 2, slow: true })).toBe('low')
    expect(tier({ gpuTier: 1, slow: true })).toBe('low')
    expect(tier({ isMobile: true, saveData: true })).toBe('low')
  })

  test('reduced motion and a coarse pointer leave the tier alone', () => {
    expect(tier({ reducedMotion: true, coarsePointer: true })).toBe('medium')
  })
})

describe('start sharpness, in pixels for each point of the screen (D-164)', () => {
  const sharpness = (change: Partial<Capability>) => startSharpness({ ...laptop, ...change })

  test('a laptop: by its tier', () => {
    expect(sharpness({ gpuTier: 3 })).toBe(2)
    expect(sharpness({ gpuTier: 2 })).toBe(1.5)
    expect(sharpness({ gpuTier: 1 })).toBe(1)
    expect(sharpness({ gpuTier: 3, saveData: true })).toBe(1.5)
  })

  test('a phone starts sharp, though it draws the fewest things; with data saver one step less', () => {
    expect(sharpness({ isMobile: true, gpuTier: 3 })).toBe(2)
    expect(sharpness({ isMobile: true, gpuTier: 1 })).toBe(2)
    expect(sharpness({ isMobile: true, slow: true })).toBe(1.5)
  })

  test('a slow frame rate takes one step at a time, never below one pixel', () => {
    expect([2, 1.5, 1].map(lessSharp)).toEqual([1.5, 1, 1])
  })
})

describe('runtime drop (PerformanceMonitor)', () => {
  test('one step at a time, never below low, never up', () => {
    expect(dropTier('high')).toBe('medium')
    expect(dropTier('medium')).toBe('low')
    expect(dropTier('low')).toBe('low')
    expect(dropTier('none')).toBe('none')
  })
})

describe('Capability.saveData and Capability.slow (research R4)', () => {
  test('data saver counts as slow', () => {
    expect(readConnection({ saveData: true, effectiveType: '4g' })).toEqual({
      saveData: true,
      slow: true,
    })
  })

  test('slow-2g and 2g are slow; 3g and 4g are not', () => {
    expect(readConnection({ effectiveType: 'slow-2g' }).slow).toBe(true)
    expect(readConnection({ effectiveType: '2g' }).slow).toBe(true)
    expect(readConnection({ effectiveType: '3g' }).slow).toBe(false)
    expect(readConnection({ effectiveType: '4g' }).slow).toBe(false)
  })

  test('browsers without the Network Information API count as not slow', () => {
    expect(readConnection(undefined)).toEqual({ saveData: false, slow: false })
    expect(readConnection({})).toEqual({ saveData: false, slow: false })
  })
})

describe('isSoftwareRenderer', () => {
  test.each([
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'Google SwiftShader',
    'llvmpipe (LLVM 15.0.7, 256 bits)',
    'Mesa softpipe',
    'Microsoft Basic Render Driver',
    'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'Apple Software Renderer',
    'Software Rasterizer',
  ])('%s draws in software', (name) => {
    expect(isSoftwareRenderer(name)).toBe(true)
  })
  test.each([
    'ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 6GB Direct3D11 vs_5_0 ps_5_0, D3D11)',
    'Mali-G710',
    'Apple GPU',
    'Adreno (TM) 740',
    '',
  ])('%s is a real GPU (or unknown)', (name) => {
    expect(isSoftwareRenderer(name)).toBe(false)
  })
})
