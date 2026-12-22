# Research: Launch + Flight

Decisions for feature 003, with what was measured or checked. `docs/` wins if anything here disagrees with it.

## R1 · The System scene's own chunk, fetched while the hero shows

**Decision**:
- **Split:** everything only the flight needs lives under `src/universe/system/`. That covers the world's objects, the ship, flight, the cameras, the autopilot and the HUD. The universe entry reaches it through one dynamic `import('./system/index.ts')`. The module holds a marker string, `sp:system-entry`, like the entry's `sp:universe-entry`, so the build can find its chunks.
- **What stays in the hero chunk:** the warp painter, the stage driver, the journey store and the scene switch (a few KB), because Launch needs them before the System arrives. The toon ramp, the ink outline, the band shader and black hole E are already in the hero chunk; the System reuses them, so they cost nothing twice.
- **Fetching it:** once the hero is `ready` and the browser is idle, the entry calls the same `import()`. It downloads and evaluates the module, which only defines functions: nothing touches WebGL, `window` or `document` at module scope, and no object is built until the System scene mounts. The promise is kept and Launch awaits it. A failed fetch at idle stays silent and is tried again by Launch; a failure then leads to plain view (FR-037).
- **Not during loading:** the System is never fetched while the loading screen counts bytes, so it can't slow the hero or the ring.
- **The build lists it:** the finalize step finds the System's chunks the way it finds the universe's (the marker, then the chunk lists that name its chunk). It writes them as a second group in `universe/files.json`: `{ files, bytes, system: { files, bytes } }`. The loader keeps streaming only `files`, so the ring still counts the hero alone.
- **The size check:** a whole-world line, hero plus System, with a 4 MB limit. It fails if a System chunk appears in the hero's list, which would mean the split broke.

**Cost**:

| Part | Size (Brotli) | Basis |
|---|---|---|
| Hero today | 242.4 KB (231.7 KB chunks + 10.7 KB GPU data) | `pnpm check:size` on the current build |
| Hero additions (stage driver, warp painter, journey store) | about 5 KB | Similar in size to the hero's overlay code |
| System chunk (code, HUD, content lists) | about 30–45 KB | The study's module script is 60 KB of raw JS, about a third of it the comparison panel; the content lists add a few KB |
| **Whole world** | **about 290 KB of 4 MB** | |

**Why**: architecture.md's loading order (step 3) asks for exactly this. A module that only defines functions is cheap to evaluate early, and keeping the promise means the warp almost never waits.

**Alternatives considered**: streaming the System's files with the loader's byte reader, then importing them from the cache. No progress bar needs those bytes, so plain `import()` is enough. Putting the System in the hero chunk was rejected: it would cost every visitor who never launches about 40 KB.

## R2 · One stage driver, and one scene at a time

**Decision**:
- **One frame driver for the canvas.** `createDriver` (feature 02) moves up from inside `ObservatoryScene` into the `Universe` component, as the stage driver. Each frame it runs:
  1. the mounted scene's frame;
  2. the warp painter;
  3. R3F's `advance()`;

  all inside its `try/catch` (D-062). Scenes register their frame callback and get `invalidate()` from a small context.
- **The pause rules stay as they are:** tab hidden, stage off screen, and reduced motion after one still frame. While a warp plays, the driver never holds still.
- **The scene switch:** the `Universe` component renders `ObservatoryScene` or `SystemScene` inside the one persistent `<Canvas>`, never both. The swap happens under the warp's full cover:
  1. the Observatory unmounts, and its cleanup frees its geometries and materials (feature 02);
  2. the System mounts and builds its world;
  3. the warp continues only after the System has drawn its first frame.
- **The HUD:** the System module exports both the scene and its HUD. The HUD renders outside the canvas, outside the hidden layer ([contracts/flight-dom.md](./contracts/flight-dom.md)).
- **Lowering the tier at runtime:** `PerformanceMonitor` lowers the tier in place. The belt's `InstancedMesh.count` drops, and nothing is rebuilt.

**Why**: "One frame driver, idle means still" (r3f-scene, D-062). The warp has to keep drawing across the swap, when neither scene is mounted, so the driver can't belong to a scene. Swapping under cover means no frame ever shows half a world.

**Alternatives considered**: a second rAF just for the warp. It would break the single-driver rule, and the failure path would have two places to watch.

## R3 · The S1 warp

**Decision**:
- **What it draws:** S1 goes on a 2D canvas above the WebGL canvas, drawn the way the flight study draws it:
  - a night wash. It rises to 0.9 over the first moments while the Observatory camera tilts up (FR-001, motion.md), then on to 1;
  - streaks from the far stars that lengthen as the warp builds;
  - the black hole's bent light sweeping past;
  - the rocket climbing and shrinking into the distance.

  The study covers the scene from the first frame. Here the wash takes the first moments to rise, so the tilt the spec and motion.md ask for can be seen. Colours come from the palette tokens, and nothing flashes more than 3 times a second (motion.md).
- **Timing:** 3 s in all (`duration.warp`, SC-001): the streaks run for `duration.warp − duration.warpFlash`, then the reveal fades for `duration.warpFlash` (450 ms, new). Progress `p` runs from 0 to 1 over the streak part, stepped by the stage driver and eased as in the study. The `warp` motion token holds the timetable:
  - the **tilt** (up to `p` = 0.12): the wash rises to 0.9 and the Observatory camera pitches up by `warp.tilt`;
  - the **swap point** (`p` = 0.12, the study's): the Observatory is now behind the wash. It unmounts there, and the System mounts behind the streaks. That gives the System most of the warp to build and draw its first frame;
  - the **flash** (from `p` = 0.85): a night flash rises to 0.9;
  - the **reveal:** at the end the warp canvas clears, and the flash fades over `duration.warpFlash`, showing the ship near the sun.
- **Holding:** if the System hasn't loaded or drawn its first frame when `p` reaches 1, the streaks keep moving at full length until it has. They animate on time, not on `p`. Then the reveal plays. A failed import leads to the failure path (FR-037).
- **Skipping:** a click, tap, Space or Esc jumps to the end. That still means swapping, if the swap point hasn't come yet, and waiting for the System's first frame before the reveal. Only one warp runs at a time: a second Launch or skip only ends the current one.
- **The return:** the same drawing reversed over `duration.warpReturn` (1.4 s, new). The System unmounts at the swap point, and the Observatory mounts behind the wash and draws before the reveal.
- **Reduced motion:** a 250 ms crossfade through the night colour (`duration.reduced`: half in, half out), with the swap at the middle. **Continue flight** uses the same crossfade, then the autopilot.

**Why**: the flight study is the picked look (D-048). Swapping early behind the wash, and holding before the reveal, is what FR-003 asks for. Drawing on a 2D canvas follows how the hero draws its trail (D-060).

**Alternatives considered**: a WebGL post pass for the streaks. There is no post pass yet (D-060), and a 2D canvas is cheaper and easier to test. Swapping at the warp's middle was also rejected: it leaves the System less time to be ready, so it would hold more often.

## R4 · Flight and the address

**Decision**: the address follows the journey; the journey never follows the address alone. Every rule is in [contracts/flight-routes.md](./contracts/flight-routes.md). In short:

| What happens | Result |
|---|---|
| **Launch** | Warp out. At the cover point, `router.push('/system')`. The layer becomes fixed and full screen, and the plain map page underneath is made inert |
| **Back, or the Observatory button,** while flying | The address becomes `/`, and the reverse warp brings the hero back. The Observatory button calls `router.back()` when the entry before `/system` is the hero this visit launched from, otherwise `router.push('/')`. That way Back after a return doesn't relaunch |
| **Land** (until feature 04, D-076) | `swapTo(path)` from feature 02: S3 to the plain page. The System is **parked**: hidden and paused, not unmounted. Back to `/system` shows the flight where it was |
| **Terminal in the HUD** (until feature 05, FR-030) | S3 to the plain map at the same address. The System is parked in the same way, `sp:view` is unchanged, and Back returns to the hero |
| **Arriving at `/` while parked** | The scenes swap while the layer is hidden, with no warp, then the hero shows |
| **`/system` while the Observatory is the scene** (a first load, Forward after a return, the hero's Terminal stand-in, a link) | The plain map page, as in feature 02 (D-075) |

**Why**: one source of truth for the scene (the journey store) avoids loops between the router and the world. Parking keeps feature 02's "hidden, not unmounted" rule for stand-in pages, and the plain page under the flight stays real HTML.

**Alternatives considered**: launching whenever the address becomes `/system`. Rejected: it would turn feature 02's Terminal stand-in, a plain link or Forward into surprise warps. A `#map` hash for the Terminal stand-in was also rejected: Next.js doesn't fire `hashchange` for its own hash navigations, so following it would be fragile.

## R5 · Where the state lives

**Decision**:
- **`src/state/journey-store.ts`**, a vanilla zustand store like the mode store, so plain code (Launch, Continue flight) and the universe chunk share it. It holds:
  - the scene (`observatory` | `system`) and the phase (`hero`, `warping`, `flying`, `approaching`, `returning`, `parked`);
  - the warp's direction;
  - the camera view;
  - whether the autopilot is open, and its target;
  - the destination in range, and the last destination;
  - whether the hint has been shown;
  - whether this visit launched from the hero.

  Its actions are the only writers. They persist `sp:camera`, `sp:last` and `sp:hints` through `src/state/journey-storage.ts`, which survives blocked storage like `view-choice.ts`. The data model has the full shape.
- **Per-frame flight state** lives in plain mutable objects owned by the System scene, never in React state or the store:
  - the ship's place, heading, speed and bank;
  - the steering point;
  - the autopilot's path and progress;
  - the camera's pose.

  The frame writes the store only when a rare value changes: the destination in range, an autopilot arrival, the phase.
- **React reads the store with selectors** (the HUD, the menu, the land prompt, the hero's Continue flight), so they re-render only on those rare changes.
- **DOM state attributes** on the HUD root, written by the store subscription, never per frame: `data-journey`, `data-camera`, `data-autopilot` and `data-in-range`. CSS and the browser tests use them. The ship's transform isn't written to the DOM; tests read it from the scene (R10).

**Why**: architecture.md's slices (journey, flight, ui, prefs, progress) and r3f-scene's "no React state for per-frame data". One store for the journey keeps every transition in one tested place.

**Alternatives considered**: putting the journey into the mode store. That would mix two lifecycles: the mode store must work on plain pages with no universe at all.

## R6 · Pure, testable logic

**Decision**: the maths lives in `src/universe/logic/` as pure functions on plain numbers and small objects, with no three.js scene, no DOM and no time source. Each is unit-tested first.

| Module | What it computes | Tested for |
|---|---|---|
| `world.ts` | Destinations from the content lists: id (the plain path), kind, name, autopilot group, orbit slot, size, colour, moons, start angle | Map order, projects newest-closest, size by scope, fewer items leave no empty slot, Planet 404 never listed, every id is a site-map path |
| `orbits.ts` | Angular speed per radius (innermost about 120 s per orbit) and the place at time `t` from the fixed start layout; the slower factor for reduced motion | Same place for the same `t` every visit, periods grow outward, reduced is slower but still moves |
| `flight.ts` | One step: thrust, brake, turn, boost, drag, bank, the soft edge turning back, sliding around the sun and planets | Speeds up to max and boost max, banks into turns, frame-rate independence (two half steps ≈ one step), turns back past the edge, never inside a body |
| `steer.ts` | From a point on the plane to turn and thrust; tap or hold for a press | Turns toward the point, slows when close, a short touch that doesn't move is a tap, anything longer or moving is a hold |
| `autopilot.ts` | Start, the control point (around the sun if the straight line crosses it), arrival point and distance, duration (2–3 s), the place and heading at progress `t` toward a moving end, the hand-back | Durations in range, the path never crosses the sun, it ends at the arrival distance from where the target is now |
| `cameras.ts` | The wanted pose for each view from the ship's pose and speed, the field-of-view widening, the view order | Top-down keeps north up, the chase views turn with the ship, the order is top-down → chase → high chase |
| `range.ts` | The destination in range, with the last autopilot target winning | Nearest wins, the autopilot target wins after arrival, out of range gives none |
| `warp.ts` | From progress to tilt, streak build, cover and reveal; the hold and skip rules | The cover point and the reveal, a skip before the cover swaps at once |

- **Time:** the stage driver steps every piece. One flight step never covers more than `flight.maxStep`, so a tab coming back after a long pause doesn't make the ship jump. The warp and the autopilot take their easings from the motion tokens through GSAP's `parseEase` (`travel` for flights), so durations and easings stay tokens. GSAP keeps its `quickTo` and timelines for the hero and the DOM. This follows the study: it steps the autopilot per frame, stays frame-rate independent, pauses with the driver, and is deterministic under the test clock.
- **Geometry:** the factories return plain three objects, so unit tests count triangles and draw calls per tier (R8).

**Why**: r3f-scene's testing rules ("keep math pure and testable in Vitest without WebGL"). And a moving target is far easier to follow from a pure `bezier(t)` than from a running tween.

**Alternatives considered**: GSAP tweens for the autopilot. A tween to a target that moves needs its end point recomputed every frame, and it brings a second time source into the flight.

## R7 · The world from the content

**Decision**:
- **A destination's id is its plain page's path:**
  - `/about` (the sun), `/stack` (the ring), `/experience` (the station), `/contact` (the beacon);
  - `/projects/<slug>`, `/experiments/<slug>` and `/extras/<slug>`;
  - `/now` (the nebula) and `/dev/null` (the black hole).

  `sp:last` stores that path, Land opens it, and feature 04's addresses are the same strings.
- **Orbit slots** come from the study: projects at radii 12, 15.5 and 19 inside the belt and 30.5, 35 and 39.5 outside it, the belt between 23 and 27, the nebula at 47, the probes at 51–54, the black hole at 56, and the soft edge at 60. Projects fill the slots in date order, newest closest. With fewer than six, the outer slots stay empty and nothing else moves. Sizes are S 1.0, M 1.35 and L 1.75. These world-unit numbers are layout, so they live in code (`src/universe/system/layout.ts`), like the hero's `LAYOUT`.
- **Start angles** are fixed per slot, so every visit starts from the same layout (D-078). The station's five modules come from the roles, the asteroid names from the experiments, and the probe count from the extras.
- **Content in the chunk:** the System imports the sorted lists from `content/index.ts`. That file is browser-safe (types only from the schema, no zod). If the content's measured share of the System chunk passes 20 KB Brotli, the lists move into their own module.
- **Continue flight:** the hero shows it only for a path that is still a destination. The destination paths come from `src/lib/destinations.ts` (pure, no three.js), which `world.ts` also uses for its ids. The server-rendered hero calls it at build time and passes the paths to `HeroActions` as a prop, a few hundred bytes of HTML, so the plain first load gains no content code and plain code never imports `src/universe/` (feature 02's lint rule).

**Why**: world-3d.md derives the layout from the content. A path id needs no lookup table and carries over to feature 04 unchanged.

**Alternatives considered**: slug-style ids (`project-1`). They would need a mapping to paths everywhere, and Land and feature 04 need paths anyway.

## R8 · Budgets per tier

**Measured** in the flight study, at the high tier (150 asteroids), with its merging as it is, by walking the scene through three's devtools hook:
- **The whole scene, every object at once:** 85 objects (82 meshes, 2 point sets, 1 line set) and 73.9k triangles (38.7k for the bodies, 35.2k for the ink hulls).
- **What the camera draws at the sun:** 45 draw calls and 55.3k triangles.

**Estimates per tier.** Instancing keeps the draw calls the same on every tier; the asteroid count changes the triangles. Each asteroid is about 157 triangles with its hull.

| Tier | Asteroids | Whole scene, triangles | Draw calls if everything were in view | Budget |
|---|---|---|---|---|
| High | 150 | about 74k | 85 now, **at most 70** after merging | < 150k, < 100 |
| Medium | 100 | about 66k | the same | |
| Low (phones) | 50 | about 58k | the same | |

**Decision**:
- **Merge down to at most 70 objects** for the whole System scene, so even a view of everything stays under 100 draw calls, with room for features 06, 07 and 09:
  - the four named experiment asteroids join the belt's instanced meshes (instance colour);
  - moons merge into their planet's mesh;
  - the nebula's shapes become one mesh;
  - the protostars' dust becomes one instanced mesh;
  - the ship's flame parts merge.
- **Checking it:** a unit test counts the factories' objects and triangles per tier. A browser test reads `renderer.info.render` in the widest view (top-down at full boost) at laptop size (medium tier) and phone size (low tier).
- **Frame rate:** the study ran at 31–53 fps on SwiftShader, a software renderer, so real GPUs have a wide margin. 60 fps on a laptop and 30+ on a phone are checked by hand on Diego's devices (SC-010), with the dev-only stats overlay.
- **Memory:** after ten launches and returns, `renderer.info.memory` (geometries, textures) must equal the value after the first return (SC-006). The browser test reads it through the devtools hook, as feature 02's failure test does.

## R9 · Input and the flight's DOM

**Decision**:
- **The flight area** is one focusable element over the canvas: `tabindex="0"`, `role="group"`, an accessible name, and the controls described by the hint. After the warp, focus moves to it. A click or press on the sky also focuses it.
- **Keys only work while the flight area has focus** (FR-014). WCAG 2.1.4 allows single-character shortcuts that act only while their component has focus. The menu and text fields keep their own keys, and buttons keep Space and Enter. A key held when focus leaves is released.
- **One pointer path for mouse and touch** (`src/universe/input/press.ts`), using Pointer Events, with the study's numbers:
  - a press shorter than `touch.tapMs` (180 ms) that moves less than `touch.moveP` (8 px) is a **tap**: if it lands on a destination, it starts the autopilot (D-077);
  - anything else is a **hold**: the ship steers toward the plane point under the pointer every frame, and letting go coasts;
  - a finger steers from the moment it touches, so steering feels immediate; a tap's first 180 ms of steering is too short to notice. A mouse steers only once the button has been held for `touch.tapMs`, so a click never jerks the ship.
- **Hit areas:** a destination's tap area is its projected radius, but never under `touch.hitPx` (22 px), so it is at least 44 px across (WCAG 2.5.8 asks for 24 px).
- **Touch layout:**
  - the flight area has `touch-action: none` on `/system`, so the page never scrolls under a finger;
  - **Boost** and **Land** are buttons that take their own pointers, so steering and Boost work together with two fingers;
  - a touch that starts on the HUD never steers.
- **The plain page under the flight** (header, `main`, footer) is made `inert` while flying, and the HUD sits outside it. Hidden focus targets can't hide behind the scene (WCAG 2.4.11), and D-075 makes the autopilot everyone's list. The skip link targets the flight area while flying.
- **The canvases stay `aria-hidden`.** The labels layer is `aria-hidden` too: the autopilot is the labels' accessible twin. The HUD and the flight area live outside the hidden layer, since a focusable element inside `aria-hidden` is an error.
- **Announcements** go through the existing live region (`announce()`): arriving in the system, autopilot flights and arrivals, entering a destination's range (once each time), the camera view, and the return to the Observatory.

**Why**: constitution principle I and X, quality.md's WCAG 2.2 AA, and the spec's FR-014, FR-015 and FR-039.

## R10 · Testing flight

**Decision**:
- **Time:** Playwright's `page.clock`, as in feature 02 (R8 there). The stage driver reads `requestAnimationFrame` and `performance.now`, so tests install the clock, pause it and step it with `runFor`. A warp is 3 s of fake time, so ten launches and returns take seconds.
- **Keys:** `keyboard.down` and `up` with the flight area focused, stepping the clock between them.
- **Touch:**
  - **taps:** `locator.tap()` / `touchscreen.tap()` on the phone project (`hasTouch`);
  - **holds and two-finger presses:** a test helper sends trusted touches through a DevTools Protocol session (`Input.dispatchTouchEvent`: start, then clock steps, then end). Chromium turns those into pointer events, which the site listens to. `dispatchEvent` alone isn't used, because it makes untrusted events.
- **Where destinations are on screen:** each label in the labels layer has `data-dest` with its path. Its box gives the tap point.
- **Reading the world from the test side:** an init script installs three's devtools hook (as feature 02's failure test does) and keeps the renderer and the scene. Tests read:
  - the ship's transform (`scene.getObjectByName('ship')`);
  - `renderer.info.render` for the budget check;
  - `renderer.info.memory` for SC-006.

  The site has no test switches.
- **Forcing failures:** the lost context and the crash flag work as in feature 02. A failed System download is `page.route` aborting the files in the manifest's `system` group.
- **Pure logic in Vitest** (R6), the journey store's transitions and storage, and the HUD's DOM pieces with Testing Library: the menu's roles and keys, the camera button's name, the land prompt, the phone buttons' sizes.
- **Light runs:** one spec file at a time, `--workers=1`, while building. The full run only with Diego's OK.

## R11 · Page security policy

**Decision: no change.** Checked piece by piece:
- `import()` of the System's chunks is same-origin script, allowed by `script-src 'self'`.
- The warp and the labels draw on canvases and set `style.translate` through the CSSOM. That isn't an inline style attribute, so `style-src 'self'` is enough. HUD code never calls `setAttribute('style')`.
- No new `fetch`: the import loads the chunks.
- No worker, WASM, `blob:` or `data:` URL, and no other origin.
- History changes (`router.push`, `back`) need nothing.

The security test grows to cover a launch, a flight, the autopilot, a return and a forced failure, with no policy violation logged.

## R12 · New motion tokens

**Decision**: timings and factors become tokens in `tokens/motion.json`. The values come from the flight study.
- `duration.warpReturn` (1.4 s) and `duration.warpFlash` (450 ms);
- `warp`: the timetable;
- `flight`: accel, brake, max, boost max, turn, drag, reverse, bank;
- `autopilot`: units per second, the 2 s and 3 s limits, the arrival scale and pad;
- `cameras`: each view's offsets, the damping, the field of view and its widening;
- `orbits`: the inner period, the reduced-motion factor;
- `touch`: `tapMs` (180), `moveP` (8), `hitPx` (22);
- `ambient`: tumble, blink and pulse rates.

The token rules test extends to them. World distances (orbit radii, sizes, the edge) are layout, so they stay in code (R7). The full list is in [data-model.md](./data-model.md) › Tokens.

**Why**: constitution principle III, "colours, timings and factors only from tokens", as feature 02 did with `heroLoop`, `parallax` and `pull`.
