# Stack

Versions are pinned when the project is set up (latest stable at that time), except the ones held back: **TypeScript 6.0.x** and **React 19.3.x** ([D-032](../decisions.md)), and **ESLint 9** ([D-044](../decisions.md)). Every addition beyond this list needs an entry in [decisions.md](../decisions.md).

## Decided

| Area | Choice | Why |
|---|---|---|
| Package manager | **pnpm** only | Diego's standard. `pnpm dlx` / `pnpm exec` instead of `npx`; set in `packageManager`; only `pnpm-lock.yaml` is committed; CI and Vercel install with pnpm |
| Language | **TypeScript 6.0.x** (strict) | Type safety across content, world and UI. Not 7.0: it ships without `tsserver` and the JS API our tools use (D-032) |
| Framework | **Next.js** (App Router, static export) | Diego knows it; a real HTML page per route for SEO and link previews; persistent layout for the canvas (D-015) |
| UI library | **React 19.3.x** | Comes with Next.js and R3F. R3F 9.8 supports React below 19.4: upgrade React only after R3F does |
| 3D | **three.js** 0.187 + **React Three Fiber** 9.8 + **drei** 10.7 | Declarative scenes in React. drei: `PerformanceMonitor` from feature 02; other helpers when a feature needs them ([D-061](../decisions.md)) |
| Post-processing | **@react-three/postprocessing**, when a feature needs it | Not in feature 02: the page grain overlay covers the canvas ([D-060](../decisions.md)). Later: a grain + halftone pass and bloom on the high tier |
| State | **zustand** 5.1 | Small, works inside and outside React (frame loop) |
| Animation | **GSAP** 3.15 | Timelines and `quickTo` pointer follow for the hero and the DOM (D-018); its easings (`parseEase`) for the warp and autopilot flights, which the stage driver steps per frame ([D-080](../decisions.md)). Free for commercial use, plugins included. **@gsap/react** 2.1 (`useGSAP`) reverts animations on unmount. Only inside the universe chunk, never in the plain first load ([D-061](../decisions.md)) |
| Continuous 3D motion | **maath** 0.10 (damping) | Smooth flight cameras and hovering without timelines |
| Astronomy | **Our own formulas** (`src/sky/`), checked against **astronomy-engine** 2.1 (tests only) | Never more than 0.17° apart, at about 1.7 KB instead of 37.8 KB ([D-142](../decisions.md), changes D-019) |
| Star data | Our own file of 4,933 stars, compiled by hand-run script from **Wikidata** (CC0), + our own constellation lines | Clear terms; self-hosted ([D-030](../decisions.md), [D-141](../decisions.md)) |
| Time zone → place | A small table in the repo, from the public-domain time zone database | No extra dependency, no network ([D-141](../decisions.md)) |
| Device tiers | **detect-gpu** 5.0 + drei `PerformanceMonitor` | Start tier + runtime adjustment. Benchmark data copied into `public/gpu-benchmarks/<version>/` by the build and passed as `benchmarksURL` (the default is unpkg.com) ([D-062](../decisions.md)) |
| 3D text | None in feature 02: the hero's letters are drawn on a 2D canvas in the page font ([D-060](../decisions.md)) | If a later feature needs 3D text: drei `Text` (troika) with our own font file, fallback fonts off (the default is cdn.jsdelivr.net), and a decision for its workers |
| Shaders | GLSL in TypeScript template strings | No loader needed with Turbopack |
| Terminal font | **VT323**, Google Fonts version 18, Latin file and licence in `src/terminal/` (SIL OFL 1.1, self-hosted) | 70s CRT look (D-014); no package for one file (D-111) |
| Hosting | **Vercel** | Fast start; static output moves to AWS later (D-024) |
| Process | **GitHub Spec Kit** + **ECC** agents | Spec-driven build; ECC for reviews and tests (D-025) |
| Runtime | **Node 26.x**, **pnpm 12** (pinned in `package.json`) | Vercel's default Node and the version on Diego's machine (D-044) |
| Styling | **Tailwind CSS v4**, default theme removed, themed only from the tokens | Diego's stack; a colour or size outside the tokens produces no CSS (D-044) |
| Content | TypeScript objects + Markdown strings, checked with **zod** before `next build` | Types while editing; readable build errors; zod never reaches the browser (D-044) |
| Markdown | **react-markdown**, in server components and the 3D cards; the terminal has a small reader of its own (D-111) | Shows raw HTML as text; adds nothing to the page scripts (D-044) |
| Unit and component tests | **Vitest** + **Testing Library** + **jsdom** | Fast, TS-native |
| End-to-end tests | **Playwright** (Chromium), against the exported site | Journeys in plain view + a WebGL smoke test |
| Accessibility tests | **@axe-core/playwright** (dev only) | Automatic WCAG checks inside the end-to-end tests (D-033) |
| Lint and format | **ESLint 9** (Next.js config) + **Prettier**, plus a `typecheck` script | ESLint 10 isn't supported by the Next.js config's plugins yet (D-044) |
| Bundle budget | Our own script: Brotli size of the scripts each exported page loads | size-limit can't read a page's script list (D-044) |

## Proposed (confirm in the feature plan that needs it)

| Area | Proposal | Why |
|---|---|---|
| 3D debugging | drei **`StatsGl`** + a small overlay reading `gl.info.render` (dev only) | fps, draw calls and triangles while building |

## Not used in v1 (and why)

| Tool | Reason |
|---|---|
| Physics engine (Rapier) | Arcade flight doesn't need it; for the P2 rover ([later.md](../later.md)) |
| Blender / glTF pipeline | Code-first models ([later.md](../later.md)) |
| Theatre.js | More than this scope needs; GSAP covers it |
| Audio library (Howler) | All sound is generated in code ([D-030](../decisions.md)): raw Web Audio is enough |
| CMS, database, backend | Content lives in the repo; site is static |
| Analytics with cookies or third-party trackers | Privacy by default (see [quality.md](quality.md)) |
| Google Fonts / CDNs at runtime | Self-host everything for privacy and speed |
| i18n library | English only |
| r3f-perf | Last release 2024-11; brings older copies of drei and zustand (D-032) |
| Biome | Would mean rebuilding the rules the Next.js ESLint config already has (D-032) |
