---
name: r3f-scene
description: Rules and patterns for the 3D universe in space-portfolio. Use when writing, reviewing or planning any 3D code here (React Three Fiber scenes, three.js objects built in code, toon materials, ink outlines, shaders, cameras, GSAP camera flights, device tiers, post-processing), when a Spec Kit plan or task touches src/universe, src/sky or the ship, or when checking 3D performance budgets.
---

# r3f-scene: building the 3D universe

The 3D world is a client-only layer over plain HTML. It must look like a 1970s screen-printed poster, stay inside hard budgets, and never be the only way to reach content. This skill turns the docs into coding rules. **The docs win** if they disagree with this file: then fix this file.

## Read first

| Doc | For |
|---|---|
| `docs/design/world-3d.md` | Models, materials, scenes, layout, device tiers, budgets |
| `docs/design/motion.md` | Duration and easing tokens, picks, reduced-motion mapping |
| `docs/design/art-direction.md` | P1 palette, "paper, not glass" rules |
| `docs/engineering/architecture.md` | Persistent canvas, state machine, store slices, loading order |
| `docs/engineering/quality.md` | Budgets, accessibility, definition of done |
| The feature file in `docs/features/` | What this piece must do |

**Don't write three.js, R3F, drei, postprocessing or GSAP APIs from memory.** They change between major versions. Check the installed version in `package.json`, then look the API up with context7 (`resolve-library-id` then `query-docs`).

## Non-negotiables

1. **Code-first models.** Every object is built in TypeScript from primitives, lathes, extrusions and noise. No model files, no picture files. Small tables generated in code are allowed: toon ramps and **paint grids** (surface colours from palette tokens on a low-poly sphere, nearest filter, `src/universe/system/paint.ts`, D-094).
2. **One toon material family.** `MeshToonMaterial` (or one small custom shader) with a **3-step gradient ramp** built from P1 tokens. The ramp texture uses `NearestFilter` for min and mag, or the steps blur.
3. **Ink outlines by inverted hull.** A slightly scaled copy with `side: BackSide` in the `ink` colour, sharing one material. Outlines on instanced meshes cost an extra draw call per batch: count them.
4. **Colours only from tokens.** Import the generated TS constants from `tokens/`. No hex literals in 3D code.
5. **Lighting:** one directional light from the sun plus a low ambient. **No real-time shadows**; the ramp does the shading.
6. **Post-processing:** none until a feature needs halftone or bloom; the page grain overlay covers the canvas (D-060). Then: one combined pass for paper grain + halftone, bloom **only on the high tier**, and only on the sun and the black-hole disk.
7. **One scene mounted at a time** (Observatory or System). The other is unmounted and disposed.
8. **Text:** no 3D text. The hero name's moving letters are drawn on a 2D canvas over the HTML name in the page font, and the asteroid trail on a 2D canvas behind it (D-060). Labels, cards and HUD are DOM placed from projected points. The ✦ is a shape, not a glyph.
9. **The canvas is `aria-hidden`.** Every destination also exists as HTML.

## Frame loop rules

- **No React state for per-frame data.** Ship transform, pointer and velocities live in refs or are read from the store with `getState()` inside `useFrame`. Never `setState` in `useFrame`.
- **No allocations in `useFrame`.** Reuse scratch objects declared at module scope.
- **Use `delta`.** Motion must be frame-rate independent; use maath `easing.damp*` for continuous follow.
- **One frame driver, idle means still.** The canvas runs with `frameloop="never"`; our own `requestAnimationFrame` loop calls `advance(timestamp)` inside a `try/catch` (D-062), so errors in a frame reach the failure path. It stops when the tab is hidden, the scene is off screen, the terminal is open (D-110), or under reduced motion after one still frame; it renders again only when something changes. The driver belongs to the stage (the universe component), not to a scene: scenes register their frame callback, and the warp draws between scenes (D-080).
- **One owner per property.** GSAP and `useFrame` never write the same property at the same time. Hand off explicitly (for example autopilot flight → chase camera).

```tsx
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { easing } from 'maath'
import { Group, Vector3 } from 'three'
import { useUniverse } from '@/state/store' // names illustrative: the feature 01 plan fixes them

const _target = new Vector3() // scratch, reused every frame

export function ShipRig() {
  const ref = useRef<Group>(null!)
  useFrame((_, delta) => {
    const { x, y, z } = useUniverse.getState().flight.position // transient read, no re-render
    easing.damp3(ref.current.position, _target.set(x, y, z), 0.25, delta)
  })
  return <group ref={ref}>{/* ship meshes */}</group>
}
```

## GSAP with R3F

- GSAP drives timelines, swoops and `quickTo` pointer follow (D-018). maath handles continuous damping.
- Flight motion (the ship, autopilot paths to moving targets, the warp, landings) is stepped by the frame driver from pure functions; GSAP only supplies the token easings through `gsap.parseEase` (D-080).
- Durations and easings come from `tokens/motion.json`: `flight` + `travel` for camera paths, `arrive` for stamps, `linear` for loops. No magic numbers.
- Create tweens inside `useGSAP` from `@gsap/react`, which **reverts them on unmount**.
- Tween three.js objects through refs (`camera.position`, `mesh.rotation`, `material.uniforms.uX`), never through React props.
- Every motion has its reduced-motion version from `docs/design/motion.md`. Read the flag from the store's `mode` slice: flights become a 250 ms crossfade or cut; tumbling and blinking stop; orbits keep moving very slowly.

## Device tiers and budgets

- The tier (high, medium, low, none) comes from detect-gpu at start plus drei `PerformanceMonitor` at runtime. It can **drop**, never rise, in a session.
- detect-gpu gets a self-hosted `benchmarksURL` (its default is unpkg.com).
- Counts (stars, asteroids, nebula layers), DPR cap and bloom come **from the tier config**, never hard-coded in components.

| Budget (per scene, in view) | Limit |
|---|---|
| Triangles | < 150k |
| Draw calls | < 100 |
| Frame rate | 60 fps laptop · 30+ fps mid-range phone |
| Hero download | < 1 MB compressed |
| Whole world | < 4 MB compressed |

- Use instancing for anything repeated (asteroids, satellites); merge static geometry; stars are one `Points` per field.
- Check with drei `StatsGl` plus the dev overlay that reads `gl.info.render` (calls, triangles). Development only, never shipped.

## Shaders

Write GLSL as TypeScript template strings (`/* glsl */`). No `.glsl` files or loaders.

## Memory and failure

- Geometries and materials shared by many meshes live in a module cache. Their users set `dispose={null}`, and the scene disposes the cache on unmount.
- After a scene swap, `gl.info.memory` (geometries, textures) should return to its baseline. Check it when adding objects.
- An error boundary wraps the universe; it, the frame driver's `catch` and a `webglcontextlost` listener all switch to plain view with a short notice.

## Static export and loading

- The universe is client-only: one dynamic `import()` from a client component, started after the start decision (D-062), so plain pages never load it. Nothing touches `window`, `document` or WebGL at module scope. `pnpm check:size` fails if three.js reaches any page's first load.
- Load order (architecture.md): plain HTML first → capability check at idle → R3F chunk + Observatory → prefetch System while the hero shows → terminal, audio and star data on demand.

## Testing

- Keep math pure and testable in Vitest without WebGL: orbit order and sizes from content, gravity-well force, tier selection, autopilot paths, sky conversions.
- Planet positions depend on the date (D-085, D-094): pure code takes it as an argument, the System reads `Date.now()` once when it mounts, and every browser test sets it with `page.clock.install({ time })` before the page loads.
- Factories that build geometry return plain three objects, so tests can check vertex or triangle counts against the budget.
- Playwright covers the WebGL journeys with the fake clock (`page.clock`). Read scene state from the test side through three's devtools hook (`__THREE_DEVTOOLS__`): object transforms by name, `renderer.info.render` for budgets, `renderer.info.memory` for leaks. Hold and drag touches go through a DevTools Protocol session (`Input.dispatchTouchEvent`). No test switches in the site.
- Run only the tests the change touches. Ask Diego before a full browser run.

## Done checklist (3D work)

- [ ] Looks like the poster: 3-step toon, ink outlines, token colours, no glow outside bloom rules
- [ ] Budgets hold on high and low tiers (draw calls, triangles and fps noted in the task)
- [ ] No allocations or React state updates in `useFrame`; GSAP contexts revert on unmount
- [ ] Reduced-motion version works; tab hidden pauses everything
- [ ] Scene swap returns `gl.info.memory` to baseline
- [ ] Pure logic has Vitest tests; touched tests pass
- [ ] Reviewed with the `ecc:performance-optimizer` and `ecc:react-reviewer` agents
