# Implementation Plan: Loading + Observatory Hero

**Branch**: `002-loading-and-hero` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md) (approved 2026-12-19, after clarify D-056 to D-059)

**Status**: Approved by Diego, 2026-12-19. Docs updated with D-060 to D-062. Extended after Diego's hero review (D-063 to D-065; see "Changes after the hero review") and approved by Diego, 2026-12-20; analysis fixes and D-066 approved, 2026-12-20; extended after Diego's third and fourth looks (D-069 to D-072; see "Changes after the third and fourth looks") and approved by Diego, 2026-12-21; extended after Diego's second look (D-067, D-068; see "Changes after the second hero review")

## Summary

Add the first 3D layer on top of the plain site:
- an honest loading screen around the name;
- the Observatory hero from the picked study, with the name loop and the asteroid return;
- switching between plain view and the universe, remembered on the device;
- a plain-view fallback for every failure.

The universe is one dynamic import that plain pages never load. It starts only on the home page, after a capability check at idle. It is drawn the way the study draws it: three.js for the scene, and two 2D canvases for the moving letters and the trail.

**The choices this plan settles**

| Choice | Decision | Details |
|---|---|---|
| Libraries and their cost | three 0.187, R3F 9.8, drei 10.7 (one helper), gsap 3.15, zustand 5.1, maath 0.10, detect-gpu 5.0: **232 KB Brotli**. The hero is about **280 KB of the 1 MB budget** | [R1](./research.md) |
| Keeping 3D out of plain pages | One dynamic `import()` after the start decision, proven in a scratch build. `check:size` fails if three.js reaches any first load | [R2](./research.md) |
| How the hero is drawn | Like the study: letters and trail on 2D canvases with the page font, grain from the page overlay. No 3D text, no post pass, no bloom in feature 02 | [R3](./research.md) |
| Slow connection | Data saver, or `effectiveType` `slow-2g` or `2g` | [R4](./research.md) |
| Loading progress | Real bytes: the build lists the universe's files, the loader reads them as they stream, then imports them from the browser cache | [R5](./research.md) |
| Catching every failure | One frame driver we own (`frameloop="never"` + `advance` in a `try/catch`), an error boundary and a lost-context listener, all leading to plain view | [R6](./research.md) |
| Page security policy | **No change needed**; checked library by library | [R7](./research.md) |
| Testing the loop and failures | Playwright's fake clock drives the frames. Tests force a lost context, a crash and a failed download from the test side; there are no test switches in the site | [R8](./research.md) |

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26

**Primary Dependencies**: as feature 01 (Next.js 16.5, React 19.3.1, Tailwind 4.3.5), plus three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, @gsap/react 2.1.2, zustand 5.1.0, maath 0.10.8, detect-gpu 5.0.70

**Storage**: `localStorage` `sp:view` (new), next to `sp:motion`. Nothing else

**Testing**: Vitest + Testing Library for the pure logic and the DOM pieces. Playwright (Chromium, laptop and phone) with axe and `page.clock`. Headless WebGL runs on SwiftShader, with a reported GPU name; a DevTools Protocol check covers the cache reuse

**Target Platform**: current Chrome, Edge, Firefox and Safari, from 320 px wide. The universe needs WebGL2; everything else works without it

**Project Type**: static website with a client-only 3D layer

**Performance Goals**:
- Hero under 1 MB (about 280 KB expected).
- Plain first load under 150 KB (117.7 KB today, about 125 KB expected).
- 60 fps laptop, 30+ fps mid-range phone.
- Under 150k triangles and 100 draw calls (the study uses 17.6k and 15).
- LCP under 2.0 s and CLS under 0.05.

**Constraints**: static export; no requests to other domains (detect-gpu's data is self-hosted); the page policy is unchanged; no model or texture files; colours, timings and factors only from tokens

**Scale/Scope**: one scene of about ten code-built objects, one 12 s loop, four controls on the hero and loading screen, one control in the header

## Constitution Check

*Checked before research and again after design. Result: passes, with no exceptions.*

| Principle | How this plan meets it |
|---|---|
| I. Content first | The hero text is the plain page's own `h1`, wordmark and tagline. The sections stay below the hero for everyone (D-057). Every failure leads to plain view (R6) |
| II. Print physics | Built from the picked study (D-053, D-055, D-048). Stamps, slides and S3 use the motion tokens |
| III. One palette, one source | 3D colours come from the generated token constants. The loop timetable, parallax factors and the 8 s offer become tokens (R10) |
| IV. Code-first 3D | Every object is built in code; the only texture is the 3-step ramp made in code. One scene. GPU memory is freed on unmount and checked (R6) |
| V. Budgets are features | Measured in R1: hero about 280 KB of 1 MB, first load about 125 KB of 150, the study's 17.6k triangles and 15 draw calls. `check:size` enforces the first two |
| VI. Motion is optional | Every motion has its calm version: still name with the ✦ glow, no parallax, a still disk, 250 ms fades |
| VII. Every metaphor earns its place | Each object is in the feature doc. Launch and Terminal lead to real pages (D-056, D-057) |
| VIII. Privacy | No CDN: detect-gpu's data is served by us. Only `sp:view` and `sp:motion` are stored. Tilt never leaves the browser |
| IX. Tests are required | Pure logic is written test-first (decision table, tiers, loop, progress, parallax, manifest). Every story gets Playwright with axe at both sizes. The look and the frame rate are checked by hand |
| X. Phones | The study's phone layout is built in this feature. Tilt and drag are extras; every action has a touch control. Phones get the low tier. Tests run at phone size |

**Technical constraints**: static export, pnpm only, English only and the page policy all hold. Seven new dependencies need a decision entry, and the 3D text and post-processing rows in `stack.md` change, because the hero is drawn like the study (see "Docs to update").

## Project Structure

### Documentation (this feature)

```text
specs/002-loading-and-hero/
├── spec.md              what we build (approved)
├── plan.md              this file
├── research.md          decisions, with measurements
├── data-model.md        stored choice, visit state, tiers, start decision, loop, tokens
├── contracts/
│   ├── hero-dom.md      DOM, attributes, layers, focus, announcements
│   ├── view-switching.md every control and what it writes
│   ├── headers.md       the policy (unchanged) and the new cache header
│   └── commands.md      build, size check and finalize changes
├── quickstart.md        how to prove it works
└── tasks.md             next step, /speckit-tasks
```

### Source Code (repository root)

```text
src/
├── state/               NEW: mode store (zustand), start decision, view choice storage, visit state
├── universe/            NEW, all behind the dynamic import:
│   ├── loader.ts        manifest, streaming reads, progress, abort, import()
│   ├── capability.ts    separate small chunk: WebGL2, detect-gpu, connection, tier
│   ├── driver.ts        the frame driver: advance() in try/catch, pause rules
│   ├── universe.tsx     error boundary, canvas, lost-context listener, cleanup
│   ├── observatory/     sky, stars, black hole E, hill + observatory, rock
│   ├── materials/       toon ramp, ink outline, rim light (from the study)
│   ├── shaders/         disk and lens GLSL as template strings
│   ├── overlay/         ink canvas (letters, impact) and trail canvas
│   └── logic/           loop timetable, pull speed, parallax: pure, tested
├── plain/               header gains "Enter the universe"; home hero gains the stage,
│                        actions and loading screen; boot script sets data-view
└── ui/                  notice, live region, S3 swap helper (CSS and Web Animations)
scripts/
├── copy-gpu-benchmarks.ts   NEW
├── finalize-export.ts       + universe/files.json
└── check-size.ts            + hero budget, + "no 3D in first load"
tokens/motion.json        + heroLoop, parallax, plainOffer, pull
tests/
├── unit/                 start decision, tier, connection, loop, pull, parallax, progress, manifest, view choice
├── component/            loading screen, hero actions, Enter the universe, notice, announcements
└── e2e/                  loading, hero, switching, failure, depth; security and a11y extended;
                          support/gpu-name.ts (init script)
public/gpu-benchmarks/    generated by the build, git-ignored
vercel.json               + cache header for /gpu-benchmarks/*
```

**Structure Decision**: the folders from [architecture.md](../../docs/engineering/architecture.md): `src/state/` and `src/universe/` arrive with this feature. Code that must stay out of the first load lives only under `src/universe/`. Plain code may import `src/state/`, but reaches `src/universe/` only through dynamic imports: the device-check chunk and the loader. Lint enforces this with a restricted-import rule that allows dynamic `import()`.

## How it works

```text
first paint (plain HTML: name, tagline, sections)
  └─ head script: data-view = plain | universe (provisional, no layout shift)
idle
  └─ capability chunk: WebGL2 + detect-gpu (own data) + connection → tier
       └─ start decision (data-model.md)
            ├─ unavailable → plain, no "Enter the universe"
            ├─ offer       → plain, "Enter the universe" in the header
            └─ start       → loading screen around the name
                               ├─ read universe/files.json, stream the files (ring + countdown)
                               ├─ import() from the cache → mount the scene
                               └─ first frame → T–00 stamp → hero
hero: frame driver → loop clock × pull speed → 3D scene + ink and trail canvases + name layer
any failure → stop, free GPU memory, plain page + notice + "try again"
```

## Build order

`/speckit-tasks` turns this into steps.

1. **Docs, tokens and dependencies:** record D-060 to D-062 and update the docs (below), add the motion tokens, install the libraries.
2. **Foundation, test-first:** the start decision, tier mapping, slow connection, view choice storage; the head script's provisional view; the capability chunk and the benchmark copy; the end-to-end GPU-name setup.
3. **US1, loading:** the build manifest, the loader with real progress, the loading screen, the size check's hero budget and first-load guard.
4. **US2, the hero:** materials and objects ported from the study, the frame driver, the loop, the two canvases, the hero DOM and layout, and the sections below (D-057). Diego reviews the hero on the preview, laptop and phone.
5. **US3, switching:** S3, "Enter the universe", "plain view", the stand-ins, announcements and focus.
6. **US4, failure:** the three capture points, the notice, "try again", data saver and slow connections.
7. **US5, depth:** parallax, the pull speed-up, tilt with the iOS permission, the drag.
8. **Final reviews** (code, accessibility, performance), real-device checks, the full Playwright run (with Diego's OK), converge.

## Needed from Diego

| When | What |
|---|---|
| Step 4 | Review the hero on the preview, on a laptop and a phone, against the study (SC-009) |
| Step 8 | Check the frame rate on a mid-range Android phone and the tilt permission on an iPhone |
| Step 8 | OK the full Playwright run |

## Docs to update after approval

Before `/speckit-tasks`, as for feature 01.

| Doc | Change |
|---|---|
| `decisions.md` | **D-060** the hero is drawn like the study (2D canvases for the letters and trail, page grain, no 3D text, no post pass, no bloom or lensing distortion in feature 02). **D-061** the stack for feature 02 with pinned versions, postprocessing and troika not installed yet, the page policy unchanged. **D-062** starting and loading the universe (head-script view, capability chunk, tier mapping, slow connection, byte progress from a build manifest, the new motion tokens) |
| `engineering/stack.md` | Move three, R3F, drei, gsap, zustand, maath and detect-gpu to the pinned versions. The 3D text and post-processing rows say "when a feature needs them" |
| `design/world-3d.md` | "Text in 3D": letters on a 2D canvas with the page font. Post-processing and the high tier's bloom and lensing distortion wait for the feature that needs them |
| `design/art-direction.md` | Grain over 3D: the page overlay until a post pass exists |
| `engineering/architecture.md` | Loading strategy: head-script view, capability chunk, manifest and streaming progress; the frame driver |
| `engineering/quality.md` | Testing: the fake clock, SwiftShader with a reported GPU name, the `check:size` hero budget and first-load guard |
| `design/motion.md` | Point to the new `heroLoop`, `parallax`, `plainOffer` and `pull` tokens |
| `features/02-loading-and-hero.md` | Close the open questions (letters: 2D canvas; lensing: drawn hump, no distortion) |
| `.claude/skills/r3f-scene/SKILL.md` | Rules 6 and 8, and the frame-driver pattern (after the docs, since the docs win) |

## Changes after the hero review (D-063 to D-065)

Diego reviewed the built hero on the preview (T045) and picked three changes in `docs/explorations/space-hero-review.html`. They extend US2 (Phase 9 in tasks.md); the approach above doesn't change, and no new library or policy change is needed.

| Change | How |
|---|---|
| **Antennas** (D-063) | `src/universe/observatory/hill.ts`: the review page's radio mast (pole, two arms, `red` light) and dish (pedestal, `cream` bowl with an ink outline, tripod, `sun` feed), the dish aimed at the black hole like the telescope. Parts are merged by material so they add only a few draw calls (the review page's 26 calls drop to about 20). |
| **The bent disk** (D-064) | `src/universe/shaders/disk.ts`: the review page's vertex bend (the far half, measured along the camera's direction, rises over the hole and narrows to E's arc outline) and the fragment fix that keeps the ink lines' width. `src/universe/observatory/black-hole.ts` updates that direction each frame, since parallax moves the camera. `src/universe/shaders/lens.ts` drops the top arc; it draws the bottom arc and the photon ring only. |
| **The tagline board** (D-065) | Plain markup in `src/plain/home/hero.tsx`: still line, spoken line and an empty board container ([hero-dom.md](contracts/hero-dom.md) › Tagline). The board lives in the universe chunk (`src/universe/overlay/tagline-board.ts`): the frame driver advances it, and it builds its lead and cells in that container, again whenever the hero is replaced (as the name loop finds the wordmark; a React portal would lose a replaced container). It flips with the Web Animations API (no GSAP in plain code), times and eases from the new `taglineFlap` tokens, pauses with the scene and holds the first phrase under reduced motion. Centring and the flip sequence are pure helpers in `src/universe/logic/tagline-board.ts`, with unit tests. The tagline keeps the board's height from first paint, so the swap moves nothing. |
| **Content** (D-065) | `profile.tagline` becomes `{ lead, phrases }` with rule V12 in the content check. `content/index.ts` adds `taglineLine()` (the still line), `taglineFull()` (the About line, D-066) and `taglineSpoken()`. Page descriptions and the plain hero use the still line; the About card (`src/ui/cards/about.tsx`) shows the full line in both forms. |

**Budget:** the board adds about 2 KB to the hero chunk; the plain first load gains only two spans of HTML. The antennas add about 1.4k triangles (about 19k in all, of 150k).

## Changes after the second hero review (D-067, D-068)

Diego's second look at the built hero (T045) picked two changes in `docs/explorations/space-hero-review-2.html`. They extend US2 (Phase 10 in tasks.md); the approach doesn't change.

| Change | How |
|---|---|
| **The board's own line** (D-067) | `src/universe/overlay/tagline-board.ts` writes the lead without the "·". `app/globals.css`: in universe mode the board container stacks the lead and the row of cells, left-aligned on a laptop and centred on a phone, and the tagline's minimum height is the lead's line plus the row on both sizes, so the swap still moves nothing. The still line, the spoken line and the About line don't change. |
| **The refractor** (D-068) | `src/universe/observatory/hill.ts`: the review page's S1 without its finder replaces the tube and band: a `sun` tube and dew shield, `orangeInk` lips and cradle rings, an `ink` focuser and an `orangeInk` eyepiece, moved a little further out of the dome. The scope group stays, so the aim and the sway don't change. Parts are merged by material. |

**Budget:** a few hundred more triangles and about two draw calls; no new script on plain pages.

## Changes after the third and fourth looks (D-069 to D-072)

Diego's third and fourth looks at the built hero (T045) picked four changes in `docs/explorations/space-hero-review-3.html` and `space-hero-review-4.html`. They extend US1 and US2 (Phase 11 in tasks.md).

| Change | How |
|---|---|
| **Narrower disk** (D-069) | `src/universe/observatory/black-hole.ts`: the ring's outer radius 4.2 instead of 4.7, the band edges moved so they keep their share; the group's scale keeps using 4.7 as its reference, so the hole stays the same size on screen. `src/universe/shaders/disk.ts`: the bent arc's side term becomes `(outer − 2.21)` so it meets the new edge. `bh.outer` (used by the ink overlay's disk frame) follows the new radius. |
| **Typewriter** (D-070) | Replaces the split-flap: `src/universe/logic/tagline-type.ts` (pure: the schedule of erase, pause and type steps for a phrase change, the widest phrase in letters) and `src/universe/overlay/tagline-type.ts` (builds `.tagline-type-text` and `.tagline-type-cursor` into the hero's empty container, steps on the frame driver, pauses with the scene). `src/plain/home/hero.tsx`: the container becomes `.tagline-type`. Tokens: `taglineType` replaces `taglineFlap`. CSS: the monospace line, its width in `ch`, the shrink on narrow screens, the cursor's `steps` blink; the split-flap rules and files go. |
| **Sky placeholders** (D-071) | `src/universe/observatory/sky.ts`: the two constellations (`LineSegments` and small star discs) and the three planets (toon spheres with vertex-colour bands or crater discs, ink hulls, the ringed one's rings with ink rims), placed per layout in screen fractions at the far stars' depth so they take the far stars' parallax; rebuilt on relayout, freed with the scene. About 3k triangles and 10 draw calls. |
| **Loading → hero** (D-072) | `src/state/mode-store.ts`: the first frame sets T–00 and, when the loading screen is showing and motion is allowed, `ready` follows after `duration.open`; otherwise at once. `src/plain/home/loading-screen.tsx`: the stamp starts at T–00 instead of at `ready`. `app/globals.css`: the hero's buttons and tagline fade in with the scene at `ready`. |

**Budget:** about 3k more triangles and 10 more draw calls for the sky; the typewriter is smaller than the split-flap. No new library, no change to the page security policy, no new script on plain pages.

## Risks

| Risk | What we do |
|---|---|
| A Next.js update changes how the chunk list is written, and the manifest finder breaks | The build fails with a clear line, never silently. A unit test pins the format with fixtures. Fallback: milestone progress |
| The browser doesn't reuse the streamed files for the import (double download) | The DevTools Protocol test catches it. Fallback: milestone progress weighted by size |
| detect-gpu misrates a device | `PerformanceMonitor` lowers the tier during the visit; plain view is always one click away |
| The head script guesses "universe" and the real check says no | One layout shift on rare devices; Lighthouse CLS is checked on the preview |
| The 2D letters don't line up with the HTML text on some systems | Font and metrics are read from the HTML wordmark at runtime; checked on Windows, iOS and Android |
| SwiftShader is slow in CI | The fake clock makes loop tests independent of real frame rate; frame rate is checked by hand |
| R3F caps React below 19.4 | Already held at 19.3 (D-032) |

## Complexity Tracking

No exceptions to the constitution.
