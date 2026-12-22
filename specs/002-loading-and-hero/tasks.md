---
description: "Task list for feature 002, loading + Observatory hero"
---

# Tasks: Loading + Observatory Hero

**Input**: [spec.md](./spec.md), [plan.md](./plan.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: required (constitution IX). Pure logic is written test-first: write the test, see it fail, then write the code. Run only the tests a task touches. Ask Diego before a full Playwright run; CI runs everything. How the 3D looks and its frame rate are checked by hand.

**Rules for every task**:
- pnpm only (`pnpm add`, `pnpm exec`, `pnpm dlx`), and `docs/` is the source of truth.
- Colours, timings and factors come only from the tokens. No `style` attributes in HTML.
- 3D code follows the `r3f-scene` skill. Look up three, R3F, drei and GSAP APIs with context7 for the pinned versions.
- Nothing outside `src/universe/` imports three, R3F, drei, gsap, maath or detect-gpu.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel with the other [P] tasks next to it (different files, no unfinished dependency)
- **[Story]**: the user story from spec.md (US1–US5)
- **⛔ Gate**: needs Diego; the tasks that depend on it wait

---

## Phase 1: Setup

**Purpose**: dependencies, tokens, config and the end-to-end setup for WebGL.

- [x] T001 Add the pinned dependencies from `specs/002-loading-and-hero/research.md` R1 with `pnpm add` (exact versions): three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, @gsap/react 2.1.2, zustand 5.1.0, maath 0.10.8, detect-gpu 5.0.70, plus `@types/three` matching 0.187 as a dev dependency. Check that `pnpm typecheck` and `pnpm build` still pass in `package.json` / `pnpm-lock.yaml`
- [x] T002 [P] Write the failing token tests first in `tests/unit/tokens.test.ts`: the `heroLoop`, `parallax`, `plainOffer` and `pull` groups exist with the values in `specs/002-loading-and-hero/data-model.md` › New tokens, and are exported to CSS and TypeScript. Then add them to `tokens/motion.json`, teach `scripts/tokens.ts` the new groups if needed, and run `pnpm tokens` to regenerate `tokens/generated/`
- [x] T003 [P] Ignore `public/gpu-benchmarks/` in `.gitignore`. Add `Cache-Control: public, max-age=31536000, immutable` for `/gpu-benchmarks/(.*)` to `vercel.json` (the local server already reads its headers from it), with a failing test first in `tests/unit/vercel-config.test.ts` (`specs/002-loading-and-hero/contracts/headers.md`)
- [x] T004 [P] Add a `no-restricted-imports` rule in `eslint.config.mjs`. Files in `app/`, `src/plain/`, `src/ui/`, `src/state/` and `src/lib/` may not statically import `three`, `@react-three/*`, `gsap`, `@gsap/react`, `maath`, `detect-gpu` or anything under `src/universe/`; dynamic `import()` stays allowed (plan › Structure Decision). Prove it fires on a throwaway file, then delete the file
- [x] T005 [P] Create the end-to-end support in `tests/e2e/support/universe.ts`:
  - an init script that makes `WEBGL_debug_renderer_info` report a desktop GPU name, and drops `failIfMajorPerformanceCaveat`, so the device check accepts SwiftShader (research R8);
  - an opt-in init script that makes the next WebGL draw call throw when `window.__spCrash = true`;
  - a console listener that fails the test on any console error or page error (FR-030, SC-010), on by default for every universe test;
  - helpers: install and pause `page.clock` before `goto`, wait for `html[data-universe]`, lose the context with `WEBGL_lose_context`, read `out/universe/files.json`, record requests, and a Chromium DevTools Protocol session that reports cache hits.

  Export a Playwright `test` with these as fixtures.

---

## Phase 2: Foundational

**Purpose**: the mode store and the start decision that every story uses. **Blocks every story.**

### Tests first ⚠️

- [x] T006 [P] Write failing tests in `tests/unit/start-decision.test.ts` for every row of `specs/002-loading-and-hero/data-model.md` › Start decision, including "Enter the universe" overriding the table unless the tier is `none`, D-059 (remembered universe + data saver → start, one tier lower), and plain view remembered with and without WebGL2 from the head script (offer / unavailable, no device check)
- [x] T007 [P] Write failing tests in `tests/unit/tier.test.ts` for data-model.md › Device tier: the mapping table in research R4, one step lower for `Capability.saveData` or `Capability.slow`, never below `low`, a runtime drop of one step that never rises. Also cover data-model.md › `Capability.slow` (`saveData`, `effectiveType` `slow-2g` or `2g`, a missing API counts as not slow)
- [x] T008 [P] Write failing tests in `tests/unit/view-choice.test.ts` for data-model.md › View choice (`sp:view`):
  - only `plain` and `universe` are stored;
  - blocked storage keeps the choice in memory with no error.

  Also cover data-model.md › Visit state (`plainThisVisit`, `failedThisVisit`): memory only.
- [x] T009 [P] Write failing tests in `tests/unit/mode-store.test.ts` for data-model.md › Universe status:
  - every transition in its diagram;
  - a plain pick from any status → `off`, writing `sp:view = plain`;
  - `<html data-view>` and `<html data-universe>` follow the store (`contracts/hero-dom.md` › State attributes).
- [x] T010 [P] Write failing tests in `tests/unit/boot-script.test.ts` that run `BOOT_SCRIPT` in jsdom with stubbed storage, `WebGL2RenderingContext`, `navigator.connection` and the path. Check the provisional `data-view` rules in research R4 step 1, and that the existing `data-js` and `data-motion` behaviour is unchanged

### Implementation

- [x] T011 [P] Implement `src/state/start-decision.ts` (data-model.md › Start decision) and `src/state/tier.ts` (data-model.md › Device tier, `Capability.saveData`, `Capability.slow`) as pure functions, until T006 and T007 pass
- [x] T012 [P] Implement `src/state/view-choice.ts` (data-model.md › View choice `sp:view`; › Visit state `plainThisVisit`, `failedThisVisit` in memory) until T008 passes
- [x] T013 Implement the zustand store in `src/state/mode-store.ts`: view, data-model.md › Universe status (every transition), tier, visit state, and the html attribute sync, until T009 passes
- [x] T014 Extend `src/plain/boot-script.ts` with the provisional `data-view` until T010 passes. Keep it small; the build recomputes its policy hash. The CSS that lays the home page out from `html[data-view]` (the hero stage's height before first paint, no layout shift) comes with the stage in T028, so the plain site is unchanged until then
- [x] T015 [P] Write `scripts/copy-gpu-benchmarks.ts`. It copies `node_modules/detect-gpu/dist/benchmarks/*.json` to `public/gpu-benchmarks/<detect-gpu version>/`. Run it before `next build` in `pnpm build` and before `pnpm dev` (`package.json`), with a test in `tests/unit/copy-gpu-benchmarks.test.ts` on a temporary folder (`contracts/commands.md`)
- [x] T016 Implement `src/universe/capability.ts` (its own dynamic chunk): WebGL2 context check, `getGPUTier({ benchmarksURL: '/gpu-benchmarks/<version>' })`, `matchMedia` for reduced motion and coarse pointer, and `navigator.connection`. It returns data-model.md › Capability `webgl2`, `gpuTier`, `isMobile`, `saveData`, `slow`, `reducedMotion` and `coarsePointer`. Add the client component `src/plain/universe-gate.tsx`, mounted once in `app/layout.tsx`. When plain view is remembered it skips the device check and uses the head script's WebGL2 result (data-model.md › Start decision, row 2; FR-021). Otherwise, at idle it imports the capability chunk, runs the start decision with the route and the store, and writes the result to the store. Test with a mocked capability in `tests/component/universe-gate.test.tsx`

**Checkpoint**: run `pnpm test` for the touched files and `pnpm build`. The plain site behaves as before, and `html[data-universe]` reaches `off` or a decision.

---

## Phase 3: User Story 1 - See the name at once, then a short, honest loading screen (Priority: P1) 🎯 MVP

**Goal**: the name paints first. Then a 12-segment ring and the T–03 → T–00 countdown follow the real download; at T–00 the patch stamps and the scene appears.

**Independent test**: open `/` on a laptop and as a phone with a slowed connection. The name and tagline show before any universe file. The ring and countdown follow the download. "continue in plain view" appears after 8 s and isn't remembered.

### Tests for User Story 1 ⚠️

- [x] T017 [P] [US1] Write failing tests in `tests/unit/universe-manifest.test.ts` for the finder: given fixture chunks in `tests/fixtures/universe/`, find the chunk holding the marker `sp:universe-entry`, then the chunk list that includes it, and return paths and raw sizes. A missing marker or list throws the message in `contracts/commands.md`
- [x] T018 [P] [US1] Write failing tests in `tests/unit/progress.test.ts` for data-model.md › Loading progress:
  - `segments` from `bytesRead`, `bytesTotal` and `firstFrame`;
  - `countdown` thresholds;
  - the milestone fallback without a manifest;
  - `offerShown` after `plainOffer`.
- [x] T019 [P] [US1] Extend `tests/unit/check-size.test.ts` with failing cases: a first-load script containing `WebGLRenderer` fails with the message in `contracts/commands.md`; universe chunks plus the largest benchmark over 1 MB fail; the two new report lines are printed
- [x] T020 [P] [US1] Write failing component tests in `tests/component/loading-screen.test.tsx` against `contracts/hero-dom.md` › Loading screen:
  - progressbar role, label, value and value text;
  - the countdown text;
  - "plain view" from the start;
  - "continue in plain view" hidden until 8 s (fake timers);
  - no stamp under reduced motion;
  - the screen never covers the name.
- [x] T021 [P] [US1] Write failing end-to-end tests in `tests/e2e/loading.spec.ts`, laptop and phone:
  - first contentful paint happens before the first universe file's response;
  - the ring reaches 12 and T–00, then `data-universe=ready`;
  - each file in `universe/files.json` is fetched from the server once and the import is a cache hit (DevTools Protocol);
  - with the universe files delayed by `page.route`, "continue in plain view" appears after 8 s, shows plain view, and a reload tries the universe again (D-058);
  - no device without WebGL2 sees a loading screen;
  - axe passes on the loading screen.

### Implementation for User Story 1

- [x] T022 [US1] Create the universe entry `src/universe/universe.tsx`. It exports the marker string `sp:universe-entry` and mounts a minimal R3F `<Canvas>` (`frameloop="never"`, `aria-hidden`, DPR from the tier) drawing the sky only, and reports its first frame to the store. US2 replaces the sky with the Observatory
- [x] T023 [US1] Add the manifest step to `scripts/finalize-export.ts` until T017 passes. It writes `out/universe/files.json` (`contracts/commands.md`) and fails the build if the chunks aren't found
- [x] T024 [US1] Extend `scripts/check-size.ts` with the hero budget and the first-load guard until T019 passes. Run `pnpm build && pnpm check:size` and note the hero size in the task — measured 2026-12-19: hero 205.8 KB Brotli of 1 MB (universe chunks 195.1 KB + largest GPU benchmark 10.7 KB); plain first load 123.4 KB on the home page, 119.7 KB elsewhere
- [x] T025 [P] [US1] Implement `src/state/progress.ts` (in the plain bundle: the loading screen needs it before the universe chunk exists) (data-model.md › Loading progress `segments`, `countdown`, `offerShown`) until T018 passes
- [x] T026 [US1] Implement `src/universe/loader.ts` (its own small dynamic chunk):
  - fetch `universe/files.json`;
  - stream every file with an `AbortController`, counting `bytesRead` and `bytesTotal` into the store (data-model.md › Loading progress);
  - then `import('./universe')`;
  - fall back to milestones when there is no manifest;
  - drop the result if the view changed meanwhile (research R5).

  `src/plain/universe-gate.tsx` calls it when the decision is "start".
- [x] T027 [US1] Build the loading screen `src/plain/home/loading-screen.tsx` with the feature 01 mission patch, the 12-segment ring, the countdown, "plain view" and "continue in plain view" (data-model.md › Visit state `plainThisVisit`). Make T020 pass. Styles go in `app/globals.css`: the stamp with `arrive` and `open`, CSS and Web Animations only, no GSAP. Render it inside the hero in `src/plain/home/hero.tsx` while `data-universe` is `checking` or `loading`
- [x] T028 [US1] Make `src/plain/home/hero.tsx` the universe-mode stage: `100svh` from `html[data-view="universe"]` in `app/globals.css`, so it has its height before first paint (moved from T014), the name block unchanged as the page's `h1`, wordmark and tagline (`contracts/hero-dom.md`). Position the universe layer in `app/layout.tsx` and `app/globals.css` over the first screen only (research R9). Hide the plain header in universe mode on `/` (D-057, moved from T042), so the stage is exactly the first screen and the loading screen's buttons are on it
- [x] T029 [US1] Run T017–T021 until they pass at both sizes, then `pnpm build && pnpm check:size`
- [x] T030 [US1] Run `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel on US1 (tell them: pnpm only, `docs/` is the source of truth). Fix the findings in the main session

---

## Phase 4: User Story 2 - Watch the black hole eat the name and the asteroid bring it back (Priority: P1)

**Goal**: the Observatory scene from the picked study (D-053, D-055, D-060), the 12 s name loop with the asteroid return, the hero actions, and the plain sections below the hero (D-057).

**Independent test**: open the hero on a laptop and as a phone. Step one loop with the fake clock and check each phase, the readable time, what screen readers hear, the keyboard order, and the sections below.

### Tests for User Story 2 ⚠️

- [x] T031 [P] [US2] Write failing tests in `tests/unit/loop.test.ts` for data-model.md › Name loop:
  - `phase` at each boundary from the `heroLoop` tokens;
  - the pull order (✦ first, then the letters nearest the hole);
  - the return middle-out, whole by `wholeBy`;
  - the colour steps;
  - the name whole for ≥ ⅓ of the loop;
  - `t` wrapping with `timeScale`.
- [x] T032 [P] [US2] Write failing tests in `tests/unit/observatory-budget.test.ts`. The geometry factories in `src/universe/observatory/` and `src/universe/materials/` return plain three objects; together they stay under 150k triangles and 100 draw calls at every tier, and the toon ramp uses `NearestFilter` with three steps from the palette tokens
- [x] T033 [P] [US2] Write failing component tests in `tests/component/hero.test.tsx` against `contracts/hero-dom.md`:
  - one `h1` with the full name;
  - the wordmark with accessible name "Diegox" and hidden letters;
  - the tagline;
  - the actions in the order Launch, Terminal, plain view, each at least 44 px;
  - Launch scrolls to `#projects` and focuses its heading;
  - Terminal links to `/system`;
  - the plain header is hidden in universe mode on `/`;
  - `sp:view` is unchanged by Launch and Terminal (D-056, D-057);
  - there is no Continue flight control (FR-019).
- [x] T034 [P] [US2] Write failing end-to-end tests in `tests/e2e/hero.spec.ts`, laptop and phone, with the fake clock:
  - `data-phase` at 0, 5, 8.5, 9.5 and 10.8 s;
  - `data-phase` sampled every 100 ms over three loops: whole ≥ 4 s of every 12 (SC-003);
  - the HTML letters hidden only while their drawn copy moves;
  - axe on the hero;
  - the keyboard order;
  - the sections below reachable by Tab, and no frames drawn while scrolled away;
  - Launch and Terminal stand-ins, with a reload of `/` still opening the hero;
  - the phone layout (black hole above the name, full-width actions);
  - reduced motion: `data-phase` stays `whole`;
  - resize the viewport from laptop to phone mid-loop: the layout switches and `data-phase` keeps advancing (edge case);
  - turn reduced motion on during the pull: the name is whole at once; turn it off: the loop restarts from `whole` (edge case).

### Implementation for User Story 2

- [x] T035 [P] [US2] Port the study's materials to `src/universe/materials/`: `toon.ts` (3-step ramp `DataTexture`, `NearestFilter`), `outline.ts` (inverted hull, one shared `ink` material), `rim.ts` (rim-light shader). Use a module cache with `dispose()`, and colours from `tokens/generated/tokens.ts`
- [x] T036 [P] [US2] Port black hole E's shaders to `src/universe/shaders/disk.ts` and `src/universe/shaders/lens.ts` as `/* glsl */` template strings with the `flare` and `e` uniforms, and the lens orientation from the study
- [x] T037 [US2] Build the scene objects in `src/universe/observatory/`:
  - `layout.ts`: the study's `LAYOUT.laptop` and `LAYOUT.phone`, switching at the breakpoint without a reload;
  - `sky.tsx`;
  - `stars.tsx`: two `Points` fields, counts from the tier;
  - `black-hole.tsx`: disk, lens, void, photon ring, tilted so the hump is on top;
  - `hill.tsx`: rim-lit silhouette hill and observatory with the `orangeInk` door, `sun` windows and a `sun` telescope aimed at the black hole's screen position (D-055);
  - `rock.tsx`: noise-displaced icosahedron with toon material and outline.

  Make T032 pass, and replace the sky-only scene from T022.

  *Built as plain three.js factories (`.ts`, created and disposed by the scene component) rather than one component per object. The sky is the study's CSS gradient (`sky` → `horizon`) behind a transparent canvas, as in the study, so there is no `sky` object.*
- [x] T038 [US2] Implement the frame driver `src/universe/driver.ts` (research R6):
  - one `requestAnimationFrame` loop calling `advance(timestamp)` inside a `try/catch` that calls the store's `fail()`;
  - pause on `visibilitychange`, on `IntersectionObserver` (stage off screen), off the `/` route, and under reduced motion after one still frame;
  - re-render on resize, tier or motion changes.

  No allocations or React state updates per frame.
- [x] T039 [P] [US2] Implement `src/universe/logic/loop.ts` (`loopAt(t)`, ported from the study's `at(t)`; data-model.md › Name loop `t`, `phase` and the per-letter state, progress and colour step) until T031 passes
- [x] T040 [US2] Implement the 2D overlays in `src/universe/overlay/`:
  - `ink.ts`: letters while they move (thin ribbons, colour steps, `holeClip` at the event horizon, the print offset at the first tug), plus the impact ring and shards;
  - `trail.ts`: the three-band comet trail, clipped around the rock.

  Draw from `loopAt(t)` (data-model.md › Name loop per-letter state and colour step). Read the font and metrics from the HTML wordmark's computed style. Toggle the HTML letters' visibility and the hero's `data-phase` from the driver, by ref, only when they change (`contracts/hero-dom.md` › `data-phase`).
- [x] T041 [US2] Compose `src/universe/universe.tsx`: the canvas, the scene, the overlays mounted over the hero by layer (`contracts/hero-dom.md` › Layers), drei `PerformanceMonitor` lowering the tier one step on decline, and the loop driven by the frame driver. Under reduced motion: a still disk and a CSS glow on the ✦ in `app/globals.css`
- [x] T042 [US2] Add the hero actions in `src/plain/home/hero-actions.tsx`:
  - **▶ Launch:** the feature 01 B4 button plus the B3 orbiting spark in CSS, stopped under reduced motion. It scrolls to Projects (smooth; a jump under reduced motion) and focuses its heading.
  - **>_ Terminal:** a link to `/system`; S3 comes in US3.
  - **plain view:** wired to the store in US3; it writes nothing yet. *Built: already calls the store's `pickPlain()`, which exists since Phase 2, so the button isn't dead at the T045 review; US3 adds S3 and the announcement.*

  The header is already hidden in universe mode on `/` (moved to T028 so the stage is exactly the first screen). Lay the actions full width at the bottom on phones. Make T033 pass.
- [x] T043 [US2] Run T031–T034 until they pass at both sizes. Check `gl.info.render` (calls, triangles) in a development overlay, and note the figures in the task

  *Measured 2026-12-19 by counting WebGL draws in Chrome: 15 draw calls and about 17.6k triangles per frame at 1280 × 800 and 412 × 860, 60 fps on a desktop GPU (the study: 17.6k, 15). Hero download 214.0 KB Brotli of 1 MB.*
- [x] T044 [US2] Run `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel on US2 (pnpm only, `docs/` is the source of truth). Fix the findings in the main session

  *Fixed: a relayout now redraws (a resize under reduced motion left the canvases blank); a missing 2D context goes to the failure path; a lower tier changes the stars in place instead of rebuilding the scene; drei's `PerformanceMonitor` restarts after every pause (its first sample would span the gap); the phase resets when the hero is found again; per-layout rim materials stay out of the module cache; the visibility observer reads its newest record; a falling letter is replanned when the disk moves. Left for US3: the "Plain view on" announcement (T050). Kept: the slow ✦ glow under reduced motion (motion.md, SC-008).*
- [x] T045 ⛔ Gate [US2]: push the branch and ask Diego to review the hero on the preview, on a laptop and a phone, against `docs/explorations/space-hero-study.html` and the picks in `docs/explorations/space-hero-review.html` (SC-009). His changes go into the docs first, then the code

---

## Phase 5: User Story 3 - Switch between plain view and the universe, and keep the choice (Priority: P1)

**Goal**: both ways, with S3, remembered, announced, and with nothing downloaded when plain view is remembered (`contracts/view-switching.md`).

**Independent test**: switch both ways on a laptop and as a phone, reload, and check the remembered choice, the announcement and focus. With plain view remembered, no universe file is requested.

### Tests for User Story 3 ⚠️

- [x] T046 [P] [US3] Write failing component tests in `tests/component/enter-universe.test.tsx`:
  - the header control is absent while checking and for "unavailable";
  - shown for "offer" at both sizes;
  - it writes data-model.md › View choice `sp:view = universe`.
- [x] T047 [P] [US3] Write failing component tests in `tests/component/announcer.test.tsx` for the live region messages and focus targets in `contracts/hero-dom.md` › Live region announcements
- [x] T048 [P] [US3] Write failing end-to-end tests in `tests/e2e/switching.spec.ts`, laptop and phone:
  - plain view from the hero: S3, "Plain view on", focus on the `h1`, remembered after a reload;
  - with plain view remembered, three pages open with zero universe requests, counting the scene chunks, the manifest, the device-check chunk and `/gpu-benchmarks/*` (SC-005), and "Enter the universe" is still shown;
  - "Enter the universe" on `/about` opens the hero on `/`, "Universe on", remembered;
  - Terminal plays S3 to `/system`;
  - switching during loading aborts and mounts nothing;
  - a device without WebGL2 (init script) never shows the control;
  - S3 becomes a 250 ms fade under reduced motion;
  - axe after each switch.

### Implementation for User Story 3

- [x] T049 [P] [US3] Implement the S3 swap helper `src/ui/s3-swap.ts` with the Web Animations API: `scene`, `leave` and `slide` tokens, and `reduced` under reduced motion. Include a variant that runs before and after a client-side navigation (`contracts/view-switching.md` › Transitions)
- [x] T050 [P] [US3] Implement the live region `src/ui/announcer.tsx`, mounted in `app/layout.tsx`, until T047 passes
- [x] T051 [US3] Add "Enter the universe" in `src/plain/enter-universe.tsx` and place it in `src/plain/site-header.tsx` at both sizes. It runs the device check first if it hasn't run, and hides itself when the tier is `none`. Then it writes data-model.md › View choice `sp:view = universe`, plays S3, navigates to `/` with the router and starts the universe. Make T046 pass
- [x] T052 [US3] Wire "plain view" (hero and loading screen) and Terminal to the store and S3 in `src/plain/home/hero-actions.tsx` and `src/plain/home/loading-screen.tsx`. A plain pick aborts loading, unmounts and frees the scene, writes data-model.md › View choice `sp:view = plain` ("continue in plain view" sets › Visit state `plainThisVisit` instead) and moves focus to the page's `h1`. Terminal plays S3, navigates to `/system` and writes nothing
- [x] T053 [US3] Run T046–T048 until they pass at both sizes
- [x] T054 [US3] Run `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel on US3. Fix the findings in the main session

---

## Phase 6: User Story 4 - Still get everything when the 3D can't run or fails (Priority: P1)

**Goal**: every failure leads to the plain page for the same address, with a notice and "try again"; the remembered choice is never changed. Data saver and slow connections offer the universe instead of starting it (D-059).

**Independent test**: force a crash and a lost context, block a download, and turn on data saver, on a laptop and as a phone. Check the plain page, the notice, "try again" and the address.

### Tests for User Story 4 ⚠️

- [x] T055 [P] [US4] Add failing tests to `tests/unit/mode-store.test.ts`:
  - `fail()` from `loading` and from `ready` sets data-model.md › Visit state `failedThisVisit` and never writes `sp:view`;
  - "try again" clears it and goes to `checking`;
  - the start decision returns "offer" on `/` while `failedThisVisit` is set.
- [x] T056 [P] [US4] Write failing component tests in `tests/component/failure-notice.test.tsx` against `contracts/hero-dom.md` › Failure notice: `role="alert"`, the message, and a focusable "try again" of at least 44 px
- [x] T057 [P] [US4] Write failing end-to-end tests in `tests/e2e/failure.spec.ts`, laptop and phone:
  - lost context, a crash (`window.__spCrash`) and an aborted universe download each show the plain page within 1 s at the same address, with the notice (SC-006);
  - no canvas is left in the DOM (SC-010);
  - "try again" starts the universe again;
  - a reload starts it again (choice unchanged);
  - data saver and `2g` (emulated `navigator.connection`) with no choice → plain with "Enter the universe";
  - with `sp:view = universe` → it starts, one tier lower (D-059);
  - axe on the notice.

### Implementation for User Story 4

- [x] T058 [US4] Add the three capture points in `src/universe/universe.tsx` and `src/universe/driver.ts`: an error boundary around the universe tree, the driver's `catch`, and a `webglcontextlost` listener on the canvas, all calling `fail()`. `fail()` stops the driver, unmounts the scene, disposes the module cache, calls `renderer.dispose()` and `forceContextLoss()`, and sets data-model.md › Universe status `failed` and › Visit state `failedThisVisit` (research R6). Check that `gl.info.memory` returns to zero
- [x] T059 [US4] Build `src/ui/failure-notice.tsx`, shown in `app/layout.tsx` when `data-universe=failed`, with "try again" calling the store, which clears data-model.md › Visit state `failedThisVisit` and goes to `checking`. Make T055 and T056 pass
- [x] T060 [US4] Apply data saver and the slow connection to the tier in `src/universe/capability.ts`, through `src/state/tier.ts`. Make sure "offer" shows "Enter the universe" in the header
- [x] T061 [US4] Run T055–T057 until they pass at both sizes
- [x] T062 [US4] Run `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel on US4. Fix the findings in the main session

---

## Phase 7: User Story 5 - Feel the depth: parallax and the pull (Priority: P2)

**Goal**: pointer and tilt parallax by depth, the pull speed-up near the black hole, and the limited drag. All of it is off under reduced motion.

**Independent test**: move the pointer across the hero, near the black hole and out of the window; on a phone, tilt (synthetic events) and drag. Check the offsets, the loop speed and the return to rest.

### Tests for User Story 5 ⚠️

- [x] T063 [P] [US5] Write failing tests in `tests/unit/parallax.test.ts` for data-model.md › Parallax:
  - offset = −input × factor × max per layer;
  - the tilt mapping and clamp;
  - 0 when the pointer leaves;
  - all 0 under reduced motion;
  - the idle drift inside the range.
- [x] T064 [P] [US5] Write failing tests in `tests/unit/pull.test.ts` for data-model.md › Name loop `timeScale`: 1 outside the pull zone, rising to the `pull` token's 1.6 at the black hole, using the zone size per layout
- [x] T065 [P] [US5] Write failing end-to-end tests in `tests/e2e/depth.spec.ts`:
  - laptop:
    - the name layer moves at most 16.8 px across and 9.6 px down;
    - it returns to rest when the pointer leaves the window;
    - with the fake clock, the pointer near the black hole reaches `gone` sooner than without it;
  - phone:
    - synthetic `deviceorientation` events move the name layer;
    - a horizontal drag on the sky changes the view without scrolling;
    - a vertical swipe still scrolls;
  - reduced motion: nothing moves.

### Implementation for User Story 5

- [x] T066 [P] [US5] Implement `src/universe/logic/parallax.ts` (data-model.md › Parallax) and `src/universe/logic/pull.ts` (data-model.md › Name loop `timeScale`) until T063 and T064 pass
- [x] T067 [US5] Add the camera nudge in `src/universe/observatory/camera-rig.ts` with `gsap.quickTo` (`follow`, `slide`), created and disposed in the scene's one effect (research R6: one frame driver, so no separate React component or `useGSAP`). Move the DOM name layer by its depth factor in the driver, and smooth data-model.md › Name loop `timeScale` with `easing.damp` near the black hole (pointers only). The offsets come from data-model.md › Parallax
- [x] T068 [US5] Add `src/universe/input/tilt.ts`:
  - on the first tap on the hero, call `DeviceOrientationEvent.requestPermission()` where it exists;
  - use tilt after permission, and the idle drift without it;
  - keep tilt readings in memory only.
- [x] T069 [US5] Add the drag on the sky in `src/universe/input/drag.ts`: horizontal only, limited yaw, the sky set to `touch-action: pan-y pinch-zoom` in `app/globals.css` (left to the browser while the page is zoomed), never starting on text or a control. Then run T063–T065 until they pass
- [x] T070 [US5] Run `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel on US5. Fix the findings in the main session

---

## Phase 8: Polish and finishing

- [x] T071 [P] Extend `tests/e2e/security.spec.ts`: no policy violation and no request to another domain with the universe loading and running, after each switch and after a forced failure (`contracts/headers.md` › Must hold). After those journeys, `localStorage` holds only `sp:view` and `sp:motion` (FR-029)
- [x] T072 [P] Extend `tests/e2e/a11y.spec.ts`: forced colours and 200% zoom on the hero, the loading screen and the notice (FR-030)
- [x] T073 [P] Update the status in `CLAUDE.md` and `docs/README.md`, and add the benchmark copy step to the Commands section of `CLAUDE.md`
- [x] T074 Run `ecc:code-reviewer`, `ecc:a11y-architect` and `ecc:performance-optimizer` in parallel on the whole feature (pnpm only, `docs/` is the source of truth). Fix the findings in the main session
- [x] T075 Run quickstart scenario 14 and Lighthouse (mobile profile) on the preview for `/` in universe mode and for a plain page: LCP under 2.0 s, CLS under 0.05, the hero under 1 MB, the first load under 150 KB. Write the results in the PR description — 2026-12-21, on the preview (two runs each, mobile profile): `/` performance 90, LCP 1.7–1.8 s (the loading screen's patch is the LCP element), CLS 0, TBT 350–380 ms; `/about` performance 100, LCP 0.9–1.4 s, CLS ≤ 0.003, TBT 20–40 ms; accessibility and best practices 100 on both; SEO fails only "blocked from indexing" (Vercel's preview `X-Robots-Tag: noindex`). Hero 242 KB of 1 MB, first load ≤ 125.6 KB, no 3D code on plain pages
- [x] T076 Ask Diego first, then run `ecc:e2e-runner` for the full Playwright suite in `tests/e2e/` at both sizes — 2026-12-21: 638 tests, 581 passed, 42 skipped, 15 failed under 8 workers and all passed on a serial rerun (none real). Hardened after: the universe wait is 15 s (software-rendered scenes under load) and the 44 px check rounds the height
- [x] T077 ⛔ Gate: Diego runs the by-hand checks in `specs/002-loading-and-hero/quickstart.md` on real devices: the look against the study, 60 fps on the laptop and 30+ fps on the mid-range Android phone, the tilt permission on an iPhone (SC-004, SC-009) — 2026-12-21: Diego checked it on all his devices, looking good
- [x] T078 Run `/speckit-converge` and repeat it with `/speckit-implement` until it reports "Converged" — 2026-12-21: converged, no tasks added (every FR and SC maps to built code and tests; what remains are T075 on the preview, T076 and T077)
- [x] T079 ⛔ Gate: Diego approves the feature against `specs/002-loading-and-hero/spec.md`. Commit and push only when Diego asks — approved by Diego, 2026-12-21

---

## Phase 9: Hero review changes (D-063 to D-065)

**Goal**: Diego's picks from his review of the hero (T045): antennas beside the observatory, the disk bent up into E's thin arc, and the tagline turning on a split-flap board. **Runs right after US2, before T045 closes.**

**Independent Test**: the hero matches `docs/explorations/space-hero-review.html` (O3, J1, T3) at laptop and phone size; the tagline flips every 3 s, centred, still with reduced motion and in plain view, read once by screen readers.

- [x] T080 [P] [US2] Add the `taglineFlap` tokens to `tokens/motion.json`, with the fold and unfold easings pointing to the existing `leave` and `slide`, run `pnpm tokens`, and extend `tests/unit/tokens.test.ts` (data-model.md › New tokens `taglineFlap`)
- [x] T081 [P] [US2] Test first in `tests/unit/content-schema.test.ts`, `tests/unit/content-check.test.ts` and `tests/unit/content-index.test.ts`, then change the tagline to `{ lead, phrases }` with rule V12 in `content/schema.ts` and the content check, update `content/profile.ts`, add `taglineLine()`, `taglineFull()` and `taglineSpoken()` to `content/index.ts`, use the still line in `app/layout.tsx`, `app/page.tsx` and `app/about/page.tsx`, and show the full line in both forms of `src/ui/cards/about.tsx`, test first in `tests/component/` (D-066). Also update `tests/unit/no-copied-content.test.ts` (the lead and each phrase as facts), add V12 to `scripts/check-content.ts`, and change the `check:content` row in `CLAUDE.md` to V1–V12 (data-model.md › Tagline `Profile.tagline.lead`, `Profile.tagline.phrases`)
- [x] T082 [P] [US2] Unit tests first in `tests/unit/tagline-board.test.ts` for the board helpers in `src/universe/logic/tagline-board.ts`: the width, centring with blank cells on both sides, the next phrase wrapping, and the flip sequence (random letters then the target, unchanged cells skipped) with a seeded random (data-model.md › Tagline board)
- [x] T083 [US2] Failing browser tests in `tests/e2e/hero.spec.ts` for FR-032: the centred first phrase on the board, the next phrase after 3 s on the controllable clock, the board hidden from assistive tech with the spoken line holding every phrase, no flips with reduced motion, the still line and no board in plain view, one row inside a 320 px phone, every phrase in the About section in plain view and with JavaScript off (D-066), and no layout shift when the board replaces the still line (a layout-shift observer, total under 0.05) (contracts/hero-dom.md › Tagline, › About line)
- [x] T084 [US2] The tagline markup in `src/plain/home/hero.tsx` (still line, spoken line, empty board container) and its CSS in `app/globals.css`: which part shows in each state, one box sized to the board from first paint so the swap moves nothing, the cells, the hinge line (`--border-thin`), letters that shrink to fit, and the About line's style (contracts/hero-dom.md › Tagline, › About line)
- [x] T085 [US2] The split-flap board in `src/universe/overlay/tagline-board.ts` with the helpers in `src/universe/logic/tagline-board.ts` (T082): built into the board container, advanced by the frame driver, Web Animations flips with the `taglineFlap` times and easings, paused with the scene, still under reduced motion; mount it in `src/universe/universe.tsx` (data-model.md › Tagline board)
- [x] T086 [P] [US2] The bent disk (D-064): the vertex bend and the ink-width fix in `src/universe/shaders/disk.ts`, the camera direction each frame in `src/universe/observatory/black-hole.ts`, and the top arc removed from `src/universe/shaders/lens.ts`; compare with the review page (J1) at laptop and phone size, close up
- [x] T087 [P] [US2] The antennas (D-063): the radio mast with its red light and the radio dish aimed at the black hole in `src/universe/observatory/hill.ts`, merged by material; compare with the review page (O3) and check triangles and draw calls in the dev overlay
- [x] T088 [US2] Run the hero and loading browser tests at both sizes and `pnpm check:size`, then `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only; fixes here), then push so Diego can finish T045 on the preview

## Phase 10: Second hero review changes (D-067, D-068)

**Goal**: Diego's picks from his second look at the hero (T045): the split-flap board on its own line under "Software developer", and the telescope as a refractor. **Runs before T045 closes.**

**Independent Test**: the hero matches `docs/explorations/space-hero-review-2.html` (S1 without the finder, L1) at laptop and phone size; the swap from the still line to the board still moves nothing.

- [x] T089 [US2] Failing browser tests first in `tests/e2e/hero.spec.ts` (D-067; contracts/hero-dom.md › Tagline): the lead reads "Software developer" without the "·"; the row of cells sits below the lead on a laptop and a phone; on a laptop the row starts at the lead's left edge, on a phone both are centred; the box test still passes
- [x] T090 [US2] The board's own line: the lead without the "·" in `src/universe/overlay/tagline-board.ts`, and in `app/globals.css` the lead and the row stacked (left-aligned on a laptop, centred on a phone) with the tagline's minimum height the lead's line plus the row on both sizes (data-model.md › Tagline board)
- [x] T091 [P] [US2] The refractor (D-068) in `src/universe/observatory/hill.ts`: tube and dew shield in `sun`, lips and cradle rings in `orangeInk`, focuser in `ink`, eyepiece in `orangeInk`, moved further out of the dome, merged by material; compare with the review page (S1 without the finder) in close-up and at hero size, and check triangles and draw calls
- [x] T092 [US2] Run the hero and loading browser tests at both sizes and `pnpm check:size`, then `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only; fixes here), then push so Diego can finish T045 on the preview

## Phase 11: Third and fourth hero review changes (D-069 to D-072)

**Goal**: Diego's picks from his third and fourth looks at the hero (T045): a narrower disk, the typewriter tagline, the sky placeholders, and the hero waiting for the loading screen to leave. **Runs before T045 closes.**

**Independent Test**: the hero matches `docs/explorations/space-hero-review-4.html` (D1, E1, B4) at laptop and phone size; at T–00 no frame shows the loading screen and the hero together.

- [x] T093 [US2] Replace the `taglineFlap` tokens with `taglineType` in `tokens/motion.json` (data-model.md › New tokens `taglineType`), run `pnpm tokens`, and update `tests/unit/tokens.test.ts` first so it fails until the tokens change
- [x] T094 [P] [US2] Failing tests first: `tests/unit/tagline-type.test.ts` for the schedule (erase, pause, type with jitter in range, the widest phrase) per data-model.md › Typed line; and in `tests/e2e/hero.spec.ts` replace the split-flap tests: after 3 s whole the phrase is erased and the next typed; the cursor shows and blinks; reduced motion shows the first phrase with no cursor; one line at 320 px; the box test still passes (contracts/hero-dom.md › Tagline)
- [x] T095 [US2] The typewriter: `src/universe/logic/tagline-type.ts`, `src/universe/overlay/tagline-type.ts`, the container in `src/plain/home/hero.tsx`, and the CSS in `app/globals.css`; remove the split-flap files and rules (`src/universe/logic/tagline-board.ts`, `src/universe/overlay/tagline-board.ts`) and their tests
- [x] T096 [P] [US2] The narrower disk (D-069) in `src/universe/observatory/black-hole.ts` and `src/universe/shaders/disk.ts`: outer radius 4.2, band edges rescaled, the scale reference kept at 4.7, the arc's side term from the outer radius; compare with the review page (D1) at laptop and phone size, close up too
- [x] T097 [P] [US2] The sky placeholders (D-071) in `src/universe/observatory/sky.ts`, built from `src/universe/observatory/scene.ts`: two constellations and three planets placed per layout, spread across the sky, clear of the name, tagline, black hole and "plain view"; freed on relayout and unmount; compare with the review page (B4) and check triangles and draw calls
- [x] T098 [US1] Failing browser test first in `tests/e2e/loading.spec.ts` (D-072; contracts/hero-dom.md › Loading screen): sampled every frame from T–00, no frame shows the loading screen (opacity above 0) together with the scene, the hero's buttons or the typed tagline (opacity above 0); with reduced motion the hero shows at the first frame
- [x] T099 [US1] The loading order (D-072; data-model.md › The T–00 moment): `src/state/mode-store.ts`, `src/plain/home/loading-screen.tsx` and `app/globals.css`, with the store's unit tests in `tests/unit/mode-store.test.ts`
- [x] T100 [US2] Run the hero and loading browser tests at both sizes, the unit tests and `pnpm check:size`, then `ecc:typescript-reviewer` and `ecc:react-reviewer` in parallel (report only; fixes here), then push so Diego can finish T045 on the preview

---

## Dependencies and execution order

### Phases

- **Setup (1)**: T001 first; T002–T005 after it, together.
- **Foundational (2)**: needs Phase 1. **Blocks every story.**
- **US1 (3)**: needs Phase 2. It is the MVP: loading works with a sky-only scene.
- **US2 (4)**: needs US1 (the entry, loader and stage from T022, T026 and T028).
- **US3 (5)**: needs US2's hero actions (T042) and US1's loading screen (T027).
- **US4 (6)**: needs US2's driver and universe (T038, T041). It can run beside US3 when they touch different files; T058 and T052 both change universe teardown, so finish T052 first.
- **US5 (7)**: needs US2's driver and camera (T038, T041).
- **Polish (8)**: needs every story.
- **Hero review changes (9)**: needs US2 (T031–T044). Runs before T045 closes and before US3. T080–T082, T086 and T087 can run together; T083 → T084 → T085 in order; T084 also needs T081 (the line helpers), and T085 needs T080 (the tokens) and T082 (the helpers).

### Inside each story

Tests first, and they must fail. Then pure logic, then the parts, then a test run, and the reviews last.

### Gates

| Gate | Blocks |
|---|---|
| T045, Diego reviews the hero on the preview | US3 and later, if he asks for changes. His first review added Phase 9 (D-063 to D-065); his second added Phase 10 (D-067, D-068); his third and fourth added Phase 11 (D-069 to D-072) |
| T077, real-device checks | T079 |
| T079, Diego approves | The commit |

## Parallel examples

```text
Setup:        T001; then T002, T003, T004, T005 together
Foundational: T006, T007, T008, T009, T010 (tests) together; then T011, T012, T015 together
US1 tests:    T017, T018, T019, T020, T021 together
US2:          T031, T032, T033, T034 (tests) together; then T035, T036, T039 together
US3 tests:    T046, T047, T048 together; then T049 and T050 together
US4 tests:    T055, T056, T057 together
US5:          T063, T064, T065 together; then T066
Polish:       T071, T072, T073 together
```

Builder agents: at most two, only for [P] tasks in different folders (for example T035 in `src/universe/materials/` and T036 in `src/universe/shaders/`). Only one agent runs tests at a time.

## Implementation strategy

1. **MVP = Phases 1–3.** After T029, the home page loads the universe honestly with real progress (a sky-only scene) and every plain page is unchanged.
2. **Then US2**, the signature moment. Stop at T045 and show Diego the hero on the preview. His first review added Phase 9, his second Phase 10, his third and fourth Phase 11; then T045 again.
3. **Then US3 and US4** (both P1): switching and failure. Plain view must be reliable before depth is added.
4. **Then US5** (P2), then the polish.
5. Each phase ends with its tests passing and its reviews done, so the work can stop safely after any of them.

## Effort level

From `docs/engineering/sdd-workflow.md`:

| Tasks | Effort |
|---|---|
| Most tasks | `high` |
| **T023, T026** (manifest finder and streaming loader: real progress that depends on Turbopack's output and the browser cache) | `xhigh`, for those tasks only |
| **T037, T040** (porting black hole E, the hill and the rock; the ink and trail overlays with the spaghettification and the asteroid) | `xhigh`, for those tasks only |
| **T038, T058** (frame driver and failure capture: every error path, cleanup, GPU memory) | `xhigh`, for those tasks only |
| **T086** (the bent disk: black hole shader work) | `xhigh`, for that task only |
| T001, T003, T073 (dependencies, config, docs) | `medium` |
| A task that fails twice, or a fix that needs a plan change | Back to `xhigh` |
