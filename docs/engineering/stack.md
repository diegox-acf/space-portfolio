# Stack

Versions are pinned when the project is set up (latest stable at that time). Every addition beyond this list needs an entry in [decisions.md](../decisions.md).

## Decided

| Area | Choice | Why |
|---|---|---|
| Package manager | **pnpm** | Diego's standard |
| Language | **TypeScript** (strict) | Type safety across content, world and UI |
| Framework | **Next.js** (App Router, static export) | Diego knows it; a real HTML page per route for SEO and link previews; persistent layout for the canvas (D-015) |
| UI library | **React** | Comes with Next.js and R3F |
| 3D | **three.js** + **React Three Fiber** + **drei** | Declarative scenes in React; drei helpers (`Text`, `PerformanceMonitor`, `Html`, instancing) |
| Post-processing | **@react-three/postprocessing** | One combined grain + halftone pass; bloom on high tier |
| State | **zustand** | Small, works inside and outside React (frame loop) |
| Animation | **GSAP** | Timelines, camera flights, `quickTo` pointer follow (D-018). Free for commercial use, plugins included |
| Continuous 3D motion | **maath** (damping) | Smooth chase camera and hovering without timelines |
| Astronomy | **astronomy-engine** | Accurate sun, moon, planet positions and sidereal time in the browser (D-019) |
| Device tiers | **detect-gpu** + drei `PerformanceMonitor` | Start tier + runtime adjustment |
| Terminal font | **VT323** (SIL OFL, self-hosted) | 70s CRT look (D-014) |
| Hosting | **Vercel** | Fast start; static output moves to AWS later (D-024) |
| Process | **GitHub Spec Kit** + **ECC** agents | Spec-driven build; ECC for reviews and tests (D-025) |

## Proposed (confirm in the feature 01 plan)

| Area | Proposal | Why |
|---|---|---|
| Styling | **Tailwind CSS v4**, themed from the tokens | Diego's stack; tokens as CSS variables |
| Content validation | **zod** | Fail the build on bad or missing content |
| Unit and component tests | **Vitest** + **Testing Library** | Fast, TS-native |
| End-to-end tests | **Playwright** (Chromium by default) | Journeys in plain view + a WebGL smoke test |
| Lint and format | **ESLint** + **Prettier** (or Biome) | Standard |
| Bundle budget | **size-limit** (or Next's build output check) in CI | Enforce the JS budgets |
| 3D debugging | **r3f-perf** (dev only) | Draw calls, triangles, fps while building |
| Star data | Our own trimmed star file, compiled from a free public catalogue, + our own constellation lines ([D-030](../decisions.md)) | Feature 09 |
| Timezone → location | Small in-repo table | No extra dependency, no network |

## Not used in v1 (and why)

| Tool | Reason |
|---|---|
| Physics engine (Rapier) | Arcade flight doesn't need it; for the P2 rover ([later.md](../later.md)) |
| Blender / glTF pipeline | Code-first models ([later.md](../later.md)) |
| Theatre.js | More than this scope needs; GSAP covers it |
| Audio library (Howler) | A few code-made sounds + one loop: raw Web Audio is enough |
| CMS, database, backend | Content lives in the repo; site is static |
| Analytics with cookies or third-party trackers | Privacy by default (see [quality.md](quality.md)) |
| Google Fonts / CDNs at runtime | Self-host everything for privacy and speed |
| i18n library | English only |
