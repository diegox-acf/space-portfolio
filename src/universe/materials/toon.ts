// The shared look (r3f-scene skill, world-3d.md): a 3-step toon ramp, flat ink colours, and one
// cache for everything the scene shares, disposed when the scene unmounts (research R6).
import {
  Color,
  DataTexture,
  FrontSide,
  MeshBasicMaterial,
  MeshToonMaterial,
  NearestFilter,
  type Side,
  type Texture,
} from 'three'

const made = new Set<{ dispose: () => void }>()
const byKey = new Map<string, unknown>()

/** Registers a shared GPU resource for `disposeMaterials()`. */
export function track<T extends { dispose: () => void }>(resource: T): T {
  made.add(resource)
  return resource
}

/** One shared instance per key, created on first use. */
export function shared<T extends { dispose: () => void }>(key: string, make: () => T): T {
  let found = byKey.get(key) as T | undefined
  if (!found) {
    found = track(make())
    byKey.set(key, found)
  }
  return found
}

/** Frees every shared material, texture and geometry (scene unmount). */
export function disposeMaterials() {
  for (const resource of made) resource.dispose()
  made.clear()
  byKey.clear()
}

/** Three grey steps that the material colour multiplies: shade, mid, lit. Hard edges. */
export function toonRamp(): DataTexture {
  return shared('toon-ramp', () => {
    const steps = [90, 170, 255].flatMap((v) => [v, v, v, 255])
    const ramp = new DataTexture(new Uint8Array(steps), 3, 1)
    ramp.minFilter = NearestFilter
    ramp.magFilter = NearestFilter
    ramp.needsUpdate = true
    return ramp
  })
}

export const toon = (color: string, side: Side = FrontSide) =>
  shared(
    `toon:${color}:${side}`,
    () => new MeshToonMaterial({ color: new Color(color), gradientMap: toonRamp(), side }),
  )

export const flat = (color: string, side: Side = FrontSide) =>
  shared(`flat:${color}:${side}`, () => new MeshBasicMaterial({ color: new Color(color), side }))

/** The same toon steps over a small colour table (a paint grid, D-094). */
export const toonOver = (key: string, map: Texture) =>
  shared(`toon-over:${key}`, () => new MeshToonMaterial({ map, gradientMap: toonRamp() }))
