import type { Page } from '@playwright/test'

// Reads the 3D scene from the test side through three.js's devtools hook (feature 003 research
// R10): three.js dispatches "observe" for every renderer and scene it makes when
// `__THREE_DEVTOOLS__` exists. The site itself has no test switch.

/** Installs the hook before the page's scripts run. Call before `goto`. */
export async function installThreeHook(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const hook = new EventTarget()
    const seen = { renderers: [] as unknown[], scenes: [] as unknown[] }
    hook.addEventListener('observe', (event) => {
      const detail = (event as CustomEvent<{ isWebGLRenderer?: boolean; isScene?: boolean }>).detail
      if (detail?.isWebGLRenderer) seen.renderers.push(detail)
      else if (detail?.isScene) seen.scenes.push(detail)
    })
    Object.assign(window, { __THREE_DEVTOOLS__: hook, __spThree: seen })
  })
}

export interface Transform {
  x: number
  y: number
  z: number
  /** Rotation about the vertical axis, radians. */
  heading: number
  /** Where its own +X axis points. */
  along: { x: number; y: number; z: number }
  /** Its size in the world, 1 being its own. */
  scale: number
  visible: boolean
}

/** An object as the camera last drew it: x to the right, y up, z toward the viewer. */
export interface Seen {
  at: { x: number; y: number; z: number }
  /** Where its own +X axis points, one unit long. */
  along: { x: number; y: number; z: number }
  /** Its shader's numbers, by name. */
  values: Record<string, number>
}

export interface RenderInfo {
  calls: number
  triangles: number
}

export interface MemoryInfo {
  geometries: number
  textures: number
}

export interface ThreeReader {
  /** How many renderers three.js made: the stage keeps one canvas (D-080). */
  renderers: () => Promise<number>
  /** An object's world place and heading, by name, in the newest scene that has it. */
  transform: (name: string) => Promise<Transform | null>
  /** An object in the last frame's view, by name. */
  seen: (name: string) => Promise<Seen | null>
  /** The newest renderer's draw calls and triangles for the last frame. */
  render: () => Promise<RenderInfo>
  /** The newest renderer's live geometries and textures. */
  memory: () => Promise<MemoryInfo>
}

type Found = {
  renderers: {
    info: {
      render: { calls: number; triangles: number }
      memory: { geometries: number; textures: number }
    }
  }[]
  scenes: {
    getObjectByName: (name: string) =>
      | {
          visible: boolean
          updateWorldMatrix: (parents: boolean, children: boolean) => void
          matrixWorld: { elements: number[] }
          modelViewMatrix: { elements: number[] }
          material?: { uniforms?: Record<string, { value: unknown }> }
        }
      | undefined
  }[]
}

export function threeReader(page: Page): ThreeReader {
  return {
    renderers: () =>
      page.evaluate(() => (window as unknown as { __spThree: Found }).__spThree.renderers.length),
    transform: (name) =>
      page.evaluate((wanted) => {
        const { scenes } = (window as unknown as { __spThree: Found }).__spThree
        for (let i = scenes.length - 1; i >= 0; i--) {
          const object = scenes[i]!.getObjectByName(wanted)
          if (!object) continue
          object.updateWorldMatrix(true, false)
          const m = object.matrixWorld.elements
          // The heading: the object's forward (−z) on the plane; 0 faces −z (data-model.md).
          const heading = Math.atan2(m[8]!, m[10]!)
          const along = { x: m[0]!, y: m[1]!, z: m[2]! }
          const scale = Math.hypot(along.x, along.y, along.z)
          const { visible } = object
          return { x: m[12]!, y: m[13]!, z: m[14]!, heading, along, scale, visible }
        }
        return null
      }, name),
    seen: (name) =>
      page.evaluate((wanted) => {
        const { scenes } = (window as unknown as { __spThree: Found }).__spThree
        for (let i = scenes.length - 1; i >= 0; i--) {
          const object = scenes[i]!.getObjectByName(wanted)
          if (!object) continue
          const m = object.modelViewMatrix.elements
          const values: Record<string, number> = {}
          for (const [key, uniform] of Object.entries(object.material?.uniforms ?? {}))
            if (typeof uniform.value === 'number') values[key] = uniform.value
          return {
            at: { x: m[12]!, y: m[13]!, z: m[14]! },
            along: { x: m[0]!, y: m[1]!, z: m[2]! },
            values,
          }
        }
        return null
      }, name),
    render: () =>
      page.evaluate(() => {
        const last = (window as unknown as { __spThree: Found }).__spThree.renderers.at(-1)
        return {
          calls: last?.info.render.calls ?? -1,
          triangles: last?.info.render.triangles ?? -1,
        }
      }),
    memory: () =>
      page.evaluate(() => {
        const last = (window as unknown as { __spThree: Found }).__spThree.renderers.at(-1)
        return {
          geometries: last?.info.memory.geometries ?? -1,
          textures: last?.info.memory.textures ?? -1,
        }
      }),
  }
}
