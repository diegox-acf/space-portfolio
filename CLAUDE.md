# space-portfolio

Diego's explorable 3D portfolio: a calm **Observatory** landing where a black hole eats the name "DIEGO✦", a **Launch** into a small retro-poster solar system where the work lives as planets, a 70s front-panel **terminal**, and a **plain view** with all content and no 3D.

Owner: Diego Adrian Charca Flores ("Diegox"). Solo project, built with Claude.

## Source of truth: `docs/`

- **`docs/` wins.** If a spec, plan, task, skill or this file disagrees with a doc, the doc is right.
- **To change a decision:** add a new entry to `docs/decisions.md` (never delete history), update the affected docs, then update or regenerate the spec.
- Start with `docs/README.md` (index, status, workflow). Most used: `docs/engineering/architecture.md`, `docs/engineering/stack.md`, `docs/engineering/quality.md`, `docs/design/world-3d.md`, `docs/design/motion.md`, and the feature files in `docs/features/`.
- `docs/explorations/*.html` are visual references from ideation, not decisions.

## Process: Spec-driven development (SDD)

- **GitHub Spec Kit** runs each feature: specify → clarify → plan → tasks → analyze → implement, in `docs/roadmap.md` order (features 01 → 11).
- Spec Kit files live **outside** `docs/`: `.specify/` (constitution, templates) and `specs/NNN-feature/`. Never write Spec Kit output into `docs/`.
- Answers from `/speckit.clarify` go back into the feature file and `docs/decisions.md`.
- **ECC is only for helpers:** reviewer agents (code, TypeScript, React, accessibility architect, performance optimizer) and the e2e runner. Don't use ECC's planning flows (`prp-*`, `orch-*`, `plan`); there is one planning system.
- Status: docs done; tooling setup in progress; Spec Kit not installed yet; **no app code yet**.

## Stack (details and reasons: `docs/engineering/stack.md`)

Next.js App Router as a **static export** · TypeScript 6.0.x (strict) · React 19.3.x · three.js + React Three Fiber + drei · @react-three/postprocessing · zustand · GSAP + @gsap/react + maath · astronomy-engine · detect-gpu · Tailwind CSS v4 · zod · Vitest + Testing Library · Playwright · ESLint + Prettier · Vercel.

Constraints that shape every change:
- **Static export:** no server runtime, no middleware, no API routes, no ISR, no on-demand image optimisation.
- **The 3D universe is client-only.** It mounts once in the root layout and persists across routes. Plain HTML paints first; in plain mode the universe is never downloaded.
- **No backend, no CMS:** content lives in `content/*.ts`, validated with zod at build time.
- **Tokens:** colours, durations and easings come from `tokens/` (CSS variables + TS constants). No hard-coded hex values or timings.

## Commands

No app yet. The package scripts (dev, build, test, lint) arrive with the feature 01 scaffold; list them here when they exist.

- Package manager: **pnpm** only. Never `npm`, `npx` or `yarn`: use `pnpm dlx` and `pnpm exec`.
- Shell: prefer **bash** (Git Bash on Windows 11).

## Rules

- **Budgets are acceptance criteria** (`docs/engineering/quality.md`): LCP < 2.0 s on a mid-range phone, first-load JS for plain view < 120 KB, hero < 1 MB, whole world < 4 MB, < 150k triangles, < 100 draw calls, 60 fps laptop / 30+ fps phone.
- **Content first:** every destination exists as HTML; the canvas is `aria-hidden`; everything works by keyboard; WCAG 2.2 AA for all DOM UI.
- **Reduced motion:** every animation has its calm version from `docs/design/motion.md`.
- **Privacy:** no cookies, no trackers, no runtime CDNs (self-host fonts and libraries). Location and "feed the void" text never leave the browser.
- **Look:** retro screen-print poster everywhere: P1 palette only, 3-step toon shading, ink outlines, paper grain, no glass, blur or neon.
- **3D code:** follow the `r3f-scene` project skill (`.claude/skills/r3f-scene/`).
- **Content:** placeholders in brackets (`[Project 1]`) until the real content arrives. English only. ISO dates.

## Testing

- Unit and component tests: Vitest + Testing Library. End-to-end tests: Playwright (Chromium), covering plain-view journeys plus one WebGL smoke test.
- **Keep runs light:** run only the tests a change touches. **Ask Diego before** a full Playwright run or stress runs; CI runs the full suite.
- Definition of done is in `docs/engineering/quality.md`.

## Working with Diego

- **New big ideas:** talk them through first. No files or code until Diego says to start.
- **Visual choices:** build a small comparison page (in `docs/explorations/`) and show it. Don't ask Diego to choose from descriptions.
- Non-visual choices (stack, scope) can be plain questions.
- Commit only when asked. Use Conventional Commit messages (`feat:`, `fix:`, `docs:`, `chore:`). Branch `main`; no remote yet.
- Line endings are LF (`.gitattributes`); Diego's global `core.autocrlf` is on.

## Claude tooling in this repo

- Project plugins (`.claude/settings.json`): **typescript-lsp** (code intelligence; the project's TypeScript must include `tsserver`, so 6.x or older) and **context7** (current docs for three.js, R3F, drei, GSAP, Next.js). Look APIs up with context7 instead of writing them from memory.
- Project skill: **r3f-scene** for all 3D work.
- `.claude/settings.local.json` is personal and git-ignored.
