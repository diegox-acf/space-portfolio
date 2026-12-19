// @vitest-environment jsdom
import { afterEach, describe, expect, test, vi } from 'vitest'
import { checkCapability } from '../../src/universe/capability.ts'

// data-model.md › Capability; research R8. The end-to-end tests allow SwiftShader, so the refusal
// of software rendering is proven here, with a fake WebGL2 context.
const getGPUTier = vi.hoisted(() => vi.fn())
vi.mock('detect-gpu', () => ({ getGPUTier }))

const UNMASKED_RENDERER = 0x9246
const RENDERER = 0x1f01

/** Makes `canvas.getContext` answer with a fake context that names `renderer`, or with null. */
function fakeWebGL(renderer: string | null) {
  const loseContext = vi.fn()
  const getContext = vi.fn((_type: string, _options?: unknown) =>
    renderer === null
      ? null
      : {
          RENDERER,
          getExtension: (name: string) =>
            name === 'WEBGL_debug_renderer_info'
              ? { UNMASKED_RENDERER_WEBGL: UNMASKED_RENDERER }
              : name === 'WEBGL_lose_context'
                ? { loseContext }
                : null,
          getParameter: (name: number) => (name === UNMASKED_RENDERER ? renderer : 'WebKit WebGL'),
        },
  )
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    getContext as unknown as HTMLCanvasElement['getContext'],
  )
  return { getContext, loseContext }
}

window.matchMedia = vi.fn(() => ({ matches: false })) as unknown as typeof window.matchMedia

afterEach(() => {
  vi.restoreAllMocks()
  getGPUTier.mockReset()
})

describe('checkCapability', () => {
  test('asks for a context that refuses software rendering', async () => {
    const { getContext } = fakeWebGL(null)
    const found = await checkCapability()
    expect(getContext).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true })
    expect(found).toMatchObject({ webgl2: false, gpuTier: 0 })
    expect(getGPUTier).not.toHaveBeenCalled()
  })

  test('a known software renderer counts as tier 0, whatever detect-gpu says', async () => {
    const { loseContext } = fakeWebGL(
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device), SwiftShader driver)',
    )
    getGPUTier.mockResolvedValue({ tier: 1, isMobile: false })
    expect(await checkCapability()).toMatchObject({ webgl2: true, gpuTier: 0 })
    expect(loseContext).toHaveBeenCalledOnce()
  })

  test('a real GPU keeps detect-gpu’s tier and frees the probe context', async () => {
    const { loseContext } = fakeWebGL('ANGLE (NVIDIA, NVIDIA GeForce GTX 1060 Direct3D11, D3D11)')
    getGPUTier.mockResolvedValue({ tier: 3, isMobile: false })
    expect(await checkCapability()).toMatchObject({ webgl2: true, gpuTier: 3, isMobile: false })
    expect(loseContext).toHaveBeenCalledOnce()
  })
})
