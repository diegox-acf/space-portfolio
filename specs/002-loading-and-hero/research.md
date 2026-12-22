# Research: Loading + Observatory Hero

Feature 002. Each section gives the decision, why, and what else was considered. Measurements were taken on 2026-12-19 in a scratch folder (not in the repo).

## R1 · Libraries, versions and their cost

**Decision**: pin these versions (latest stable on 2026-12-19, all compatible with React 19.3):

| Package | Version | Used for in feature 02 |
|---|---|---|
| `three` | 0.187.0 | The scene (same version as the hero study) |
| `@react-three/fiber` | 9.8.2 | The canvas and scene tree. Peer range `react >=19 <19.4`, so React stays on 19.3 (D-032) |
| `@react-three/drei` | 10.7.9 | `PerformanceMonitor` only (runtime tier drops) |
| `gsap` + `@gsap/react` | 3.15.1 + 2.1.2 | Camera nudge with `quickTo` (D-018), reverted on unmount by `useGSAP` |
| `zustand` | 5.1.0 | The mode store, read inside and outside React |
| `maath` | 0.10.8 | `easing.damp` for the pull speed-up and the idle drift |
| `detect-gpu` | 5.0.70 | The start tier. Benchmark data self-hosted (R4) |

**Not installed in feature 02:** `@react-three/postprocessing` and `postprocessing` (no post pass yet, R3), and drei's `Text` / troika (no 3D text, R3).

**Measured cost** (esbuild, minified, React left out because the pages already load it, Brotli quality 11):

| Bundle | Brotli |
|---|---|
| three + R3F | 201.6 KB |
| + drei `PerformanceMonitor` | 202.4 KB |
| Everything above + gsap + `useGSAP` + zustand + maath `easing` + detect-gpu (**the hero's libraries**) | **232.4 KB** |
| For comparison: three + R3F + drei `Text` (troika) | 237.6 KB, plus a font file |
| For comparison: three + R3F + postprocessing (bloom) | 237.6 KB |
| detect-gpu benchmark data, largest single file (one file is fetched per device) | 10.7 KB |

**Hero download estimate**: 232 KB of libraries, about 30 to 40 KB of our own scene code, and at most 11 KB of benchmark data. That makes **about 280 KB of the 1 MB budget**. The same Next.js build put three + R3F in one 192 KB Brotli chunk, which matches the esbuild figure.

**Alternatives considered**: drei's `Text` for the letters and a post pass for grain, as `world-3d.md` describes. Each adds about 35 KB plus, for `Text`, a font file. R3 explains why the picked study needs neither.

## R2 · Keeping the universe out of the plain pages' first load

**Decision**: the universe is one dynamic `import()` from a small client component. It runs only after the start decision (R4) says "start", or after "Enter the universe". Nothing in the plain pages imports `three`, R3F, drei, gsap or maath.

**Proof (spike)**: in a scratch Next.js 16.5.3 static export, a client component that calls `import('./scene')` inside an effect produced:
- **One three + R3F chunk (896 KB raw, 192 KB Brotli).** It is not referenced by the exported HTML: not as a script tag and not as a preload.
- **A two-file list of the chunks the import needs,** kept inside the page's own client chunk. The browser fetches those files only when the import runs.

**Guard**: `pnpm check:size` gains a check. It fails if any script a page loads first contains `WebGLRenderer`, the marker of three.js. So if someone imports three into a plain component by mistake, CI catches it.

**First-load budget**: the plain pages are at 117.7 KB of 150 KB. Feature 02 adds these to them:
- zustand (0.3 KB);
- the mode store and the start decision;
- the "Enter the universe" control, the loading screen markup, the S3 swap, the notice and the announcements.

That is estimated at 5 to 8 KB, so about 125 KB. **GSAP stays out of the first load:** at 25 KB it would take the budget too close to the limit. The S3 swap, the stamp and the fades use CSS transitions and the Web Animations API with the motion tokens. GSAP only runs inside the universe chunk.

**Alternatives considered**:
- `next/dynamic` with `ssr: false`: equivalent output, but less control over when the download starts and over aborting it (R5).
- A separately built bundle in `public/`: it can't share React with the page without an import map.

## R3 · The hero is built like the picked study

**Decision (to record as D-060)**: build the hero exactly the way the picked study draws it (D-048: the render wins).
- **Eaten letters:** the name's letters are drawn on a 2D canvas above the HTML name, with the page's own font (the system font stack at weight 900, read from the HTML wordmark's computed style). This is how the study draws them.
- **Asteroid trail:** drawn on a second 2D canvas behind the HTML name. The rock itself is a 3D mesh (toon + ink outline).
- **Paper grain:** the page's existing grain overlay covers the canvas, exactly as in the study. **No post-processing pass in feature 02.**
- **No bloom and no screen-space lensing:** black hole E's drawn hump and arc are the lensing (D-053), and the study has no bloom.

**Why**:
- The wordmark uses the system font, which can't be loaded as a font file. So SDF text would need a different font, and the eaten letters would no longer match the HTML name they replace.
- The 2D route costs no font download, no troika workers (which the page policy would block, R7) and about 35 KB less code.
- The study already proves the effect at about 17.6k triangles and 15 draw calls.

**Docs to change on approval**:
- `world-3d.md`: the "Text in 3D" section, the post-processing line and the high-tier notes. Bloom and lensing distortion wait for the feature that needs them (the sun in 03).
- `art-direction.md`: the grain sentence for 3D.
- `stack.md`: the 3D text and post-processing rows.
- The `r3f-scene` skill, rules 6 and 8.

**Alternatives considered**: drei `Text` with one SDF mesh per letter (the feature doc's open-question default). That's rejected for the font mismatch and the cost. A grain and halftone pass now is rejected because the hero has no halftone and the overlay already gives the grain.

## R4 · Starting the universe: capability, tier, slow connections

**Decision (to record as D-062)**:
1. **Before first paint,** the existing head script also reads `sp:view` and sets a provisional `data-view` on `<html>`:
   - `plain` if plain view is remembered;
   - `universe` on the home page when WebGL2 exists, the connection isn't slow (or `sp:view` says universe) and plain view isn't remembered;
   - otherwise `plain`.

   CSS lays the home page out from this value, so the hero stage doesn't push the sections down after paint (CLS < 0.05).
2. **At idle** (skipped when plain view is remembered: then "Enter the universe" shows from the head script's WebGL2 check and runs the full check when clicked, FR-021, D-062), a small separate chunk (detect-gpu plus our capability module, about 4 KB) does the real check. It creates a WebGL2 context, asks detect-gpu for the GPU tier with `benchmarksURL` pointing at our own copy, and reads `matchMedia` (reduced motion, coarse pointer) and the connection.
3. **Device tier** (`world-3d.md`):

   | Condition | Tier |
   |---|---|
   | No WebGL2, or detect-gpu tier 0 | `none`: plain, "Enter the universe" hidden |
   | Phone (detect-gpu `isMobile`) | `low` |
   | Desktop tier 1 / 2 / 3 | `low` / `medium` / `high` |

   Data saver or a slow connection lowers it one step, never below `low` (D-059). `PerformanceMonitor` can drop it one step at a time during the visit; it never rises.
4. **Slow connection** = `navigator.connection.saveData` is true, or `navigator.connection.effectiveType` is `slow-2g` or `2g`. Browsers without the Network Information API (Safari, Firefox) count as not slow.
5. **The start decision** is a pure function of the route, the tier, the remembered choice, the visit state and the connection. Its table is in [data-model.md](./data-model.md) and covers FR-002, FR-003 and D-059.
6. **Benchmark data** is copied from `node_modules/detect-gpu/dist/benchmarks/` into `public/gpu-benchmarks/<version>/` by the build (git-ignored, never committed). It is served with a one-year immutable cache, because the version is in the path. One file of at most 11 KB is fetched per device, from our own domain.

**Why**:
- The cheap head check avoids layout shift for most visitors without creating a WebGL context on every page.
- The full check runs once per page view, off the critical path.
- Lowering the tier on data saver follows `journey.md` and D-059.

**Alternatives considered**:
- Running detect-gpu in the first load (+2.8 KB on every page, before it's needed).
- Remembering the tier in storage (FR-029 allows storing only the two choices).
- Treating `3g` as slow (a 280 KB download on 3G takes a few seconds, which the loading screen and its 8-second offer already handle).

## R5 · Loading progress, measured in bytes

**Decision (part of D-062)**:
- **The manifest:** the finalize step finds the universe's chunk files after `next build`. It looks for the chunk that holds a marker string exported by the universe entry, then for the chunk list that includes that file. It writes `out/universe/files.json` with each file's path and raw size.
- **The loader:** it fetches the manifest and the listed files with streaming reads, counting bytes as they arrive. Then it calls `import()`, which gets the same URLs from the browser cache (`/_next/static/*` is cached for a year, immutable).
- **What the ring shows:**
  - progress = bytes read ÷ total bytes, for 11 of the 12 segments;
  - the twelfth segment lights when the scene has rendered its first frame;
  - the countdown shows T–03 below a third, T–02 below two thirds, T–01 until the first frame, then T–00 and the stamp.
- **The build fails if the manifest can't be found,** so the progress never quietly turns fake.
- **In `pnpm dev`** there is no manifest. The loader falls back to milestone steps (check done, code loaded, first frame).
- **Abort:** switching to plain view during loading aborts the fetches (`AbortController`). If the import has already started, its result is dropped and nothing mounts.

**Why**: FR-005 asks for segments that follow the real download. `import()` gives no progress events, and Resource Timing only reports finished files. Reading the bytes ourselves is the only way to get real progress, and the browser cache makes it free.

**Checked by**:
- A unit test of the manifest finder on fixture chunks.
- An end-to-end test that the ring reaches 12 and T–00.
- A Chromium DevTools Protocol check in that test: each universe file is fetched from the server once, and the import is served from the cache.

**Alternatives considered**:
- **Milestones only:** the ring would sit still while 90% of the bytes arrive, then jump.
- **Splitting the import into several chunks:** coarse jumps, and three.js alone is about 65% of the bytes.
- **A service worker:** too much machinery for this.

## R6 · Who owns the frame loop, and catching failures

**Decision**:
- **One frame driver.** The canvas runs with `frameloop="never"`. Our own `requestAnimationFrame` loop calls R3F's `advance(timestamp)` inside a `try/catch`. Every per-frame update (the loop clock, the pull speed-up, the 2D canvases, the camera nudge) runs in that one driver. Errors thrown in a frame skip React's error boundaries, so this is the only way to catch them all.
- **Pausing:** the driver stops when the tab is hidden (`visibilitychange`), when the hero stage is off screen (`IntersectionObserver`, D-057) or off the home route, and under reduced motion after one still frame.
- **Failure capture, in three places, all reaching the same `fail()`:**
  - an error boundary around the universe tree (render and commit errors);
  - the frame driver's `catch`;
  - a `webglcontextlost` listener on the canvas.

  `fail()` stops the driver, unmounts the scene, frees GPU memory, sets `data-universe="failed"` and shows the notice with "try again" (FR-024). The remembered choice is untouched.
- **Cleanup:** geometries and materials live in a module cache with `dispose={null}` on their users. Unmounting the scene disposes the cache and calls `renderer.dispose()` and `forceContextLoss()`. Afterwards `gl.info.memory` returns to zero (FR-028).
- **Reduced motion:** after one still frame, nothing re-renders until something changes (resize, tier, motion switch). The ✦ glow is a CSS animation on the HTML wordmark.

**Why**:
- The `r3f-scene` skill needs one owner per property and "idle means still".
- Owning the loop also gives tests one clock to control (R8).

**Alternatives considered**: `frameloop="always"` plus a global `window.onerror`. That can't tell universe errors from others, and it can't pause cleanly.

## R7 · Page security policy

**Decision (part of D-061)**: **no change to the policy** in feature 02. Each library was checked against the current policy (`default-src 'self'`, script hashes, `style-src 'self'`, `img-src 'self'`, `connect-src 'self'`, no `worker-src`):

| Need | Allowed by | Notes |
|---|---|---|
| Universe chunks | `script-src 'self'` | Served from `/_next/static/` |
| detect-gpu benchmark JSON, the progress manifest and streaming reads | `connect-src 'self'` | Same origin (R4, R5) |
| R3F and GSAP setting styles | Allowed: they write through `element.style`, which a policy without `'unsafe-inline'` doesn't block | No `<style>` tags or `style` attributes in the HTML |
| Ramp textures | No image request | `DataTexture`, built in code |
| Workers, WASM, `blob:`, `data:` images | Not needed | troika (workers) and decoders are not used (R3) |

The existing browser test that fails on any policy violation is extended to the hero with the universe running and to every switch.

**Later features**: the policy gets a new decision entry the day one of these appears: a worker, WASM, a `blob:` or `data:` URL, or a request to another origin (already forbidden).

## R8 · Testing the hero

**Decisions**:
- **The loop clock:** Playwright's `page.clock` fakes `requestAnimationFrame`, `performance`, `Date` and the timers (Playwright docs, `clock.install`). The frame driver (R6) and GSAP both read those, so tests install the clock before navigating, pause it, and step through the loop with `runFor`. Production code has no test switches.
- **What tests can see:** state lives in DOM attributes that the CSS also uses:
  - `html[data-view]`;
  - `html[data-universe]` (`off`, `checking`, `loading`, `ready`, `failed`);
  - the hero's `data-phase` (`whole`, `pull`, `gone`, `return`);
  - the loading ring's `aria-valuenow`.

  Readable time is measured by sampling `data-phase` every 100 ms of fake time over three loops.
- **A GPU in CI:** headless Chromium renders WebGL with SwiftShader, a software renderer. detect-gpu doesn't know its vendor and falls back to tier 1, so the device check refuses software rendering itself: it asks for a context with `failIfMajorPerformanceCaveat`, and a known software renderer name (SwiftShader, llvmpipe, softpipe, Microsoft Basic Render) counts as tier 0. An init script in the end-to-end setup makes `WEBGL_debug_renderer_info` report a known desktop GPU name and drops `failIfMajorPerformanceCaveat`, so the universe starts. Rendering still happens in SwiftShader, which is enough for behaviour. The look and the frame rate are checked by hand on real devices (constitution IX).
- **Forcing failures, all from the test side:**
  - **Lost context:** `WEBGL_lose_context.loseContext()` on the canvas.
  - **A crash:** an init script makes the next WebGL draw call throw when the test sets a flag.
  - **A failed download:** `page.route` aborts the files listed in `universe/files.json` (routing turns off the HTTP cache, which this test doesn't need).
- **Tilt:** synthetic `deviceorientation` events at phone size. The iOS permission prompt is checked by hand on an iPhone.
- **Pure logic in Vitest:** the start decision, tier mapping, slow connection, loop timetable (phase at time, the ✦ first, letter order, readable ≥ ⅓), pull speed, parallax offsets, progress → segments and countdown, the manifest finder, and the view choice with blocked storage.

## R9 · Layout, scrolling and layers

**Decisions**:
- **Where the universe sits:** the universe layer is mounted once in the root layout (architecture), absolutely positioned over the home page's first screen. It scrolls away with the hero, and the plain sections below show on the navy page as in plain view (D-057). On other routes it is hidden and paused, and coming back doesn't reload it.
- **Layers, as in the study:** WebGL canvas (0), trail canvas (1), the HTML name block (2), ink canvas (3), the actions (4). The hero section creates no stacking context of its own, so the layers interleave. The exact contract is in [contracts/hero-dom.md](./contracts/hero-dom.md).
- **The hero stage is `100svh` tall** on phones and laptops. It follows the study's layout (`LAYOUT.laptop` and `LAYOUT.phone`); the arrangement switches at the breakpoint without a reload.
- **Drag to look around** works on the empty sky. The stage has `touch-action: pan-y`, so vertical scrolling still works on phones and only horizontal drags turn the view (limited yaw).
- **No plain header over the hero** (D-057): in universe mode on the home page, the header is hidden. The skip link stays first.

## R10 · Motion tokens and the loop timetable

**Decision (part of D-062)**: the hero's timings become tokens, so no component has raw times or factors:
- **`tokens/motion.json` gains:**
  - `heroLoop`: total 12 s, readable until 5 s, the pull until 8.5 s, the flare until 9.5 s, the asteroid run 0.6 s, whole again by 10.8 s, and the study's per-letter step and duration;
  - `parallax`: the six depth factors, max 28 px and 16 px, the tilt divisors;
  - `plainOffer`: 8 s.
- **The loop is a pure function** `loopAt(t)`, ported from the study's `at(t)`. It returns the phase and each letter's progress. The frame driver advances `t` by `delta × timeScale`. `timeScale` follows the pointer's distance to the black hole, from 1 up to 1.6, smoothed with `easing.damp`.
- **GSAP is used inside the universe only:** `quickTo` for the camera nudge (`follow`, `slide`).
- **The DOM transitions** (S3, the stamp, the fades) use CSS and the Web Animations API with the `scene`, `open`, `arrive` and `reduced` tokens.
