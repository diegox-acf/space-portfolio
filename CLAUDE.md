# space-portfolio

Diego's explorable 3D portfolio: a calm **Observatory** landing where a black hole eats the name "DIEGO✦", a **Launch** into the real solar system in a retro-poster style, where the projects are space missions (D-084), a 70s front-panel **terminal**, and a **plain view** with all content and no 3D.

Owner: Diego Adrian Charca Flores ("Diegox"). Solo project, built with Claude.

## Source of truth: `docs/`

- **`docs/` wins.** If a spec, plan, task, skill or this file disagrees with a doc, the doc is right.
- **To change a decision:** add a new entry to `docs/decisions.md` (never delete history), update the affected docs, then update or regenerate the spec.
- Start with `docs/README.md` (index, status, workflow). Most used: `docs/engineering/architecture.md`, `docs/engineering/stack.md`, `docs/engineering/quality.md`, `docs/design/world-3d.md`, `docs/design/motion.md`, and the feature files in `docs/features/`.
- `docs/explorations/*.html` are the design base: build from the options Diego picked, with their exact values. If a doc disagrees with a picked render, the render wins, unless a later decision changed that part (D-048).

## Process: Spec-driven development (SDD)

- **GitHub Spec Kit** runs each feature: `/speckit-specify` → `-clarify` → `-plan` → `-tasks` → `-analyze` → `-implement` → `-converge`, in `docs/roadmap.md` order (features 01 → 12).
- Spec Kit files live **outside** `docs/`: `.specify/` (constitution, templates) and `specs/NNN-feature/`. Never write Spec Kit output into `docs/`.
- **Stop for Diego's approval** after the spec (clarify), after the plan, and before the feature's commit.
- Tests are required in every spec (Spec Kit treats them as optional). One branch per feature: `NNN-feature-name`.
- **When something changes halfway through a feature,** follow `docs/engineering/sdd-workflow.md`: fix the highest file that is wrong (docs → spec → plan → tasks → code), then work down. Plan, behaviour and project-wide changes need Diego's approval. Never let code drift from the spec.
- **Effort level:** each step has one; remind Diego at the start of a step when it should change. See "Effort level" in `docs/engineering/sdd-workflow.md`.
- Answers from `/speckit-clarify` go back into the feature file and `docs/decisions.md`.
- **ECC is only for helpers:** reviewer agents (code, TypeScript, React, accessibility architect, performance optimizer) and the e2e runner. Don't use ECC's planning flows (`prp-*`, `orch-*`, `plan`); there is one planning system.
- **Subagents: Diego has approved these uses, no need to ask each time.**
  - After each user story, in parallel: `ecc:typescript-reviewer` + `ecc:react-reviewer`.
  - Before finishing a feature, in parallel: `ecc:code-reviewer`, `ecc:a11y-architect` (UI) and `ecc:performance-optimizer` (3D). Then `ecc:e2e-runner`.
  - Reviewers **report only**; the main session makes the fixes. Tell every agent: pnpm only (some ECC prompts say `npx`/`npm`), and `docs/` is the source of truth.
  - At most two builder agents, only for `[P]` tasks in separate folders. Only one agent runs tests at a time. One feature at a time.
- Spec Kit's CLI for this repo is pinned: `uvx --from specify-cli==1.5.1 specify …`. The global `specify` is an older version used by other projects: don't use or upgrade it here.
- Status: features 01 (plain view and foundation), 02 (loading and Observatory hero), 03 (launch and flight), 04 (real solar system, landing and cards), 05 (terminal), 06 (`/dev/null`), 07 (`/now` comet), 08 (ship cursor), 09 (real-time sky, `/sky`), 10 (sound) and 11 (Planet 404) are approved by Diego and merged into `main` (PR #1, 2026-12-19; PR #3, 2026-12-22; PR #4, 2026-12-23; PR #5, 2026-12-25; PR #6, 2026-12-26; PR #9, 2026-12-26; PR #10, 2026-12-27; PR #11, 2026-12-28; PR #13, 2026-12-29; PR #14, 2026-12-31; PR #16, 2027-01-01). The first two steps of the polish round (D-160 to D-170) are merged too (PR #18, PR #19, 2027-01-02). Now: feature 13 (phones and flight), then 14 (first impression and space), then 12 (launch).

## Stack (details and reasons: `docs/engineering/stack.md`)

Next.js App Router as a **static export** · TypeScript 6.0.x (strict) · React 19.3.x · three.js + React Three Fiber + drei · @react-three/postprocessing · zustand · GSAP + @gsap/react + maath · astronomy-engine · detect-gpu · Tailwind CSS v4 · zod · Vitest + Testing Library · Playwright · ESLint + Prettier · Vercel.

Constraints that shape every change:
- **Static export:** no server runtime, no middleware, no API routes, no ISR, no on-demand image optimisation.
- **The 3D universe is client-only.** It mounts once in the root layout and persists across routes. Plain HTML paints first; in plain mode the universe is never downloaded.
- **No backend, no CMS:** content lives in `content/*.ts`, validated with zod at build time.
- **Tokens:** colours, durations and easings come from `tokens/` (CSS variables + TS constants). No hard-coded hex values or timings.

## Commands

| Command | Does |
|---|---|
| `pnpm dev` | Content check, GPU benchmark copy, then the Next.js dev server. There is no page security policy in dev; it is written by `pnpm build` |
| `pnpm build` | Content check → copy detect-gpu's benchmark data into `public/gpu-benchmarks/` (self-hosted, git-ignored) → `next build` → finalize the export into `out/` (file names, per-page CSP, the universe file list) |
| `pnpm start` | Serves `out/` on port 4173 with the headers and address rules from `vercel.json` |
| `pnpm test` | Unit and component tests (Vitest) |
| `pnpm test:e2e` | Playwright, laptop and phone, against `pnpm start` (`BASE_URL=…` points it at a deploy). Always name the specs to run: the full run happens on GitHub |
| `pnpm lint`, `pnpm format`, `pnpm format:check`, `pnpm typecheck` | Code quality |
| `pnpm check:content` | Checks `content/` (rules V1–V14, no phone numbers) and lists the placeholders |
| `pnpm check:size` | Brotli size after a build: fails if a plain page's first load is over 150 KB, the hero over 1 MB or its files over 280 KB, the terminal over 60 KB, the ship cursor over 8 KB, tonight's sky over 120 KB (its stars over 60 KB), sound over 10 KB, or a plain page loads 3D, terminal, ship cursor, sky or sound code up front |
| `pnpm tokens` | Regenerates `tokens/generated/` from `tokens/*.json` |
| `pnpm sky:data` | Rebuilds the star list and the places in `src/sky/data/` from Wikidata and the time zone database. Only needed when those should change |

Contracts for these commands and their output: `specs/001-plain-view/contracts/commands.md`.

- Package manager: **pnpm** only. Never `npm`, `npx` or `yarn`: use `pnpm dlx` and `pnpm exec`.
- Shell: prefer **bash** (Git Bash on Windows 11).

## Rules

- **Budgets are acceptance criteria** (`docs/engineering/quality.md`): LCP < 2.0 s on a mid-range phone, first-load JS for plain view < 150 KB Brotli, hero < 1 MB, whole world < 4 MB, < 150k triangles, < 100 draw calls, 60 fps laptop / 30+ fps phone.
- **Content first:** every destination exists as HTML; the canvas is `aria-hidden`; everything works by keyboard; WCAG 2.2 AA for all DOM UI.
- **Reduced motion:** every animation has its calm version from `docs/design/motion.md`.
- **Privacy:** no cookies, no trackers, no runtime CDNs (self-host fonts and libraries). Location and "feed the void" text never leave the browser.
- **Look:** retro screen-print poster everywhere: P1 palette only, 3-step toon shading, ink outlines, paper grain, no glass, blur or neon. The terminal's screen is the one exception: its own ambers, a glow and scan lines (D-109).
- **3D code:** follow the `r3f-scene` project skill (`.claude/skills/r3f-scene/`).
- **Content:** placeholders in brackets (`[Project 1]`) until the real content arrives. English only. ISO dates.

## Testing

- Unit and component tests: Vitest + Testing Library. End-to-end tests: Playwright (Chromium), covering plain-view journeys plus one WebGL smoke test, with @axe-core/playwright for accessibility checks.
- **Keep runs light:** run only the tests a change touches, with one worker. **Never run the full Playwright suite here:** GitHub does it on every pull request, in about 8 minutes (D-122). Steps: `docs/engineering/quality.md` › The full browser run. Ask Diego before stress runs.
- Definition of done is in `docs/engineering/quality.md`.

## Working with Diego

- **New big ideas:** talk them through first. No files or code until Diego says to start.
- **Visual choices:** build a small comparison page (in `docs/explorations/`) and show it. Don't ask Diego to choose from descriptions.
- Non-visual choices (stack, scope) can be plain questions.
- Commit only when asked. Use Conventional Commit messages (`feat:`, `fix:`, `docs:`, `chore:`). Features go on their own branch (`NNN-feature-name`), fixes on `fix/short-name`. Push only when asked.
- **The GitHub repo is public.** Never commit the CV, phone number, employer-confidential details or secrets. Ask before adding personal details.
- Line endings are LF (`.gitattributes`); Diego's global `core.autocrlf` is on.

## Claude tooling in this repo

- Project plugins (`.claude/settings.json`): **typescript-lsp** (code intelligence; the project's TypeScript must include `tsserver`, so 6.x or older) and **context7** (current docs for three.js, R3F, drei, GSAP, Next.js). Look APIs up with context7 instead of writing them from memory.
- Project skill: **r3f-scene** for all 3D work.
- ECC ships about 290 skills and can't be trimmed, so use only these: `react-performance`, `nextjs-turbopack`, `react-testing`, `tdd-workflow`, `e2e-testing`, `frontend-a11y`, `benchmark`, `seo`, `verification-loop`, plus `save-session` and `resume-session`. For visual work: `frontend-design`. Skip ECC's `motion-*` (we use GSAP) and `taste*`.
- Turned off for this repo: cloudinary, gopls-lsp.
- `.claude/settings.local.json` is personal and git-ignored.
