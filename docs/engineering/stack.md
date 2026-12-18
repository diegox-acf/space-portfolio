# Stack

Versions are pinned when the project is set up (latest stable at that time), except the ones held back: **TypeScript 6.0.x** and **React 19.3.x** ([D-032](../decisions.md)), and **ESLint 9** ([D-044](../decisions.md)). Every addition beyond this list needs an entry in [decisions.md](../decisions.md).

## Decided

| Area | Choice | Why |
|---|---|---|
| Package manager | **pnpm** only | Diego's standard. `pnpm dlx` / `pnpm exec` instead of `npx`; set in `packageManager`; only `pnpm-lock.yaml` is committed; CI and Vercel install with pnpm |
| Language | **TypeScript 6.0.x** (strict) | Type safety across content, world and UI. Not 7.0: it ships without `tsserver` and the JS API our tools use (D-032) |
| Framework | **Next.js** (App Router, static export) | Diego knows it; a real HTML page per route for SEO and link previews; persistent layout for the canvas (D-015) |
| UI library | **React 19.3.x** | Comes with Next.js and R3F. R3F 9.8 supports React below 19.4: upgrade React only after R3F does |
| 3D | **three.js** + **React Three Fiber** + **drei** | Declarative scenes in React; drei helpers (`Text`, `PerformanceMonitor`, `Html`, instancing) |
| Post-processing | **@react-three/postprocessing** | One combined grain + halftone pass; bloom on high tier |
| State | **zustand** | Small, works inside and outside React (frame loop) |
| Animation | **GSAP** | Timelines, camera flights, `quickTo` pointer follow (D-018). Free for commercial use, plugins included. **@gsap/react** (`useGSAP`) reverts animations on unmount |
| Continuous 3D motion | **maath** (damping) | Smooth chase camera and hovering without timelines |
| Astronomy | **astronomy-engine** | Accurate sun, moon, planet positions and sidereal time in the browser (D-019) |
| Device tiers | **detect-gpu** + drei `PerformanceMonitor` | Start tier + runtime adjustment. Benchmark data self-hosted through `benchmarksURL` (the default is unpkg.com) |
| 3D text | drei `Text` (troika) with our own font file | Always pass `font`; self-host or turn off the fallback fonts (the default is cdn.jsdelivr.net); the ✦ is a shape, not a glyph |
| Shaders | GLSL in TypeScript template strings | No loader needed with Turbopack |
| Terminal font | **VT323** (SIL OFL, self-hosted) | 70s CRT look (D-014) |
| Hosting | **Vercel** | Fast start; static output moves to AWS later (D-024) |
| Process | **GitHub Spec Kit** + **ECC** agents | Spec-driven build; ECC for reviews and tests (D-025) |
| Runtime | **Node 26.x**, **pnpm 12** (pinned in `package.json`) | Vercel's default Node and the version on Diego's machine (D-044) |
| Styling | **Tailwind CSS v4**, default theme removed, themed only from the tokens | Diego's stack; a colour or size outside the tokens produces no CSS (D-044) |
| Content | TypeScript objects + Markdown strings, checked with **zod** before `next build` | Types while editing; readable build errors; zod never reaches the browser (D-044) |
| Markdown | **react-markdown**, in server components only | Shows raw HTML as text; adds nothing to the page scripts (D-044) |
| Unit and component tests | **Vitest** + **Testing Library** + **jsdom** | Fast, TS-native |
| End-to-end tests | **Playwright** (Chromium), against the exported site | Journeys in plain view + a WebGL smoke test |
| Accessibility tests | **@axe-core/playwright** (dev only) | Automatic WCAG checks inside the end-to-end tests (D-033) |
| Lint and format | **ESLint 9** (Next.js config) + **Prettier**, plus a `typecheck` script | ESLint 10 isn't supported by the Next.js config's plugins yet (D-044) |
| Bundle budget | Our own script: Brotli size of the scripts each exported page loads | size-limit can't read a page's script list (D-044) |

## Proposed (confirm in the feature plan that needs it)

| Area | Proposal | Why |
|---|---|---|
| 3D debugging | drei **`StatsGl`** + a small overlay reading `gl.info.render` (dev only) | fps, draw calls and triangles while building |
| Star data | Our own trimmed star file, compiled from a free public catalogue, + our own constellation lines ([D-030](../decisions.md)) | Feature 09 |
| Timezone → location | Small in-repo table | No extra dependency, no network |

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
