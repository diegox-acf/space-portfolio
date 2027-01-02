# Space Portfolio Constitution

This file turns `docs/` into rules that every spec, plan and task is checked against. `docs/` is the
source of truth: numbers and details live there and are linked from here.

## Core Principles

### I. Content First, for Everyone

- Every destination MUST exist as a real HTML page that shows its content with JavaScript disabled.
- The 3D universe MUST be a layer on top. No content may be reachable only through 3D.
- Everything MUST work with a keyboard, and all DOM UI MUST meet WCAG 2.2 AA.
- Any failure in the universe (crash, no WebGL, lost context) MUST lead to plain view.

**Why:** the spectacle is the point of the site, but nobody should need it to read the work.

### II. Print Physics

- Motion MUST slide, stamp, snap or register, using the picks in `docs/design/motion.md`.
- The look MUST follow the rules in `docs/design/art-direction.md`: P1 palette only, 3-step flat
  shading, ink outlines, paper grain. No blur, glass, gloss or neon glow.
- Visual choices the docs don't cover MUST be shown to Diego as a rendered comparison first.

**Why:** one consistent 1970s poster look is what makes the site recognisable.

### III. One Palette, One Source

- Colours, durations and easings MUST come from `tokens/`, for CSS, React and 3D alike.
- Hard-coded hex values or timings in components, shaders or scenes are not allowed.
- Content MUST live only in `content/`. Plain view, the 3D world and the terminal read the same data.

**Why:** two copies of a value always drift apart.

### IV. Code-First 3D

- Every model MUST be built in code. No model files and no image textures in v1; small generated ramp
  textures are allowed.
- Only one scene may be mounted at a time, and it MUST free its GPU memory when it unmounts.

**Why:** it keeps downloads small, the style consistent, and the craft visible to developers.

### V. Budgets Are Features

- The performance budgets in `docs/engineering/quality.md` are acceptance criteria. A feature that
  breaks one is not done.
- Every plan that adds a dependency, an asset or a scene MUST estimate its cost against those budgets.
- A budget may change only through a new entry in `docs/decisions.md`, never silently.

**Why:** a slow first visit loses the visitor before the black hole appears.

### VI. Motion Is Optional

- Every animation MUST have the reduced-motion version defined in `docs/design/motion.md`, built in the
  same feature and keeping the same meaning.
- Nothing may flash more than 3 times per second.
- Sound MUST NOT start before the visitor's first press (a click, a tap, or a key that flies, looks
  around or turns the sound on), and nothing may be conveyed by sound alone.

**Why:** motion makes some people ill, and they deserve the same site.

### VII. Every Metaphor Earns Its Place

- Each object in space MUST map to real content or a real action. Decoration may only support the
  poster look.
- Ideas outside the current spec MUST go to `docs/later.md`, not into the code.

**Why:** it keeps the world meaningful and the scope small enough to finish.

### VIII. Privacy by Default

- No cookies, trackers or runtime CDNs. Fonts, libraries and data files MUST be self-hosted, including
  files that dependencies download by default.
- Location MUST only be requested when the visitor asks for it. Location and text fed to the void MUST
  NOT leave the browser.
- Secrets, the CV and private contact details MUST NOT be committed. The repository is public.

**Why:** visitors came to look around, not to be measured.

### IX. Tests Are Required

- Every spec MUST have testable acceptance criteria, and every task list MUST include test tasks.
- Logic MUST be written test-first: a failing test, then the code. A bug fix MUST start with a test that
  fails because of the bug.
- Each user-facing feature MUST add or update Playwright tests with axe checks. How 3D looks and its frame
  rate are checked by hand on real devices.
- Local runs MUST cover only what the change touches. The full suite runs in CI.

**Why:** later features build on earlier ones, and one developer can't re-check everything by hand.

### X. Phones Are Part of Every Feature

- Every spec MUST describe the phone version, and it MUST be built in the same feature, not later.
- The phone version may be simpler, but all content MUST be there. Any feature left out on phones MUST be
  listed in the spec with the reason.
- Nothing may depend on hover, a keyboard, a mouse or device tilt. Every action MUST have a touch control
  that meets the sizes in `docs/engineering/quality.md`.
- The phone budgets in `docs/engineering/quality.md` MUST hold with the low device tier.
- Playwright tests MUST also run at phone size. Each milestone MUST be checked on a real phone.

**Why:** many visitors open a shared link on their phone first, and adding mobile at the end means
rebuilding.

## Technical Constraints

- **Static export only:** no server code, middleware, API routes, database or CMS.
- **Stack:** the libraries and held-back versions in `docs/engineering/stack.md`. Anything new needs an
  entry in `docs/decisions.md` first.
- **pnpm only:** no `npm`, `npx` or `yarn`, locally, in CI or on Vercel.
- **The universe is client-only:** it is loaded after the plain content and never downloaded in plain
  view.
- **English only,** with bracketed placeholders until real content arrives. Facts about Diego's work MUST
  NOT be invented.

## Development Workflow

- Features follow `docs/engineering/sdd-workflow.md`, one at a time, each on its own branch.
- Diego MUST approve the spec, the plan and the finished feature before the next step starts.
- When something changes halfway, the highest wrong file MUST be fixed first (docs → spec → plan → tasks
  → code). Code MUST NOT do something the spec contradicts.
- A feature is done only when `/speckit-converge` reports "Converged", the reviews in the workflow are
  resolved, and the definition of done in `docs/engineering/quality.md` is met.

## Governance

- **Order of authority:** `docs/`, then this constitution, then specs, plans and tasks. If this file
  disagrees with a doc, the doc wins and this file MUST be corrected.
- **Changing it:** record the decision in `docs/decisions.md`, update the affected doc, then update this
  file with `/speckit-constitution`. Diego approves every change.
- **Versions:** MAJOR when a principle is removed or its meaning changes, MINOR when a principle or
  section is added, PATCH for wording.
- **Checking:** every plan MUST pass its Constitution Check before and after design. `/speckit-analyze`
  and `/speckit-converge` treat a broken MUST as critical.
- **Exceptions:** a plan may break a rule only if it records why, which simpler option was rejected, and
  that Diego approved it.

**Version**: 1.0.2 | **Ratified**: 2026-12-17 | **Last Amended**: 2027-01-02
