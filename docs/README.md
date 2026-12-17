# Space Portfolio · docs

The official documentation for Diego's explorable space portfolio: a calm **Observatory** landing where a black hole eats his name, a **Launch** into a small retro-poster solar system where his work lives as planets, and a 70s **terminal** for those who prefer typing.

## Source of truth

**This `docs/` folder is the source of truth.** Everything else is derived from it.

- Spec Kit's working files live **outside** `docs/`: `.specify/` (constitution, templates) and `specs/NNN-feature/` (spec, plan, tasks). They are generated from these docs, one feature at a time.
- If a spec, plan or task disagrees with a doc here, **the doc wins**. To change a decision: update `decisions.md` and the affected doc first, then update or regenerate the spec.
- `explorations/` holds the interactive study pages from the ideation phase. They are visual references, not decisions; the decisions they led to are written in `decisions.md` and `design/`.

## Status

| Phase | State |
|---|---|
| Exploration (ideas, studies, picks) | Done · 2026-12-16 |
| Docs (this folder) | v1 written · 2026-12-16 |
| Setup (folder, git repo, Claude tooling, stack review, Spec Kit init) | Done · 2026-12-17 |
| Constitution | Next |
| Build (features 01 → 11, one Spec Kit spec each) | Not started |

## Map

| Doc | What it answers |
|---|---|
| [vision.md](vision.md) | Why this exists, for whom, goals, non-goals, success criteria, principles |
| [roadmap.md](roadmap.md) | Build order, milestones, must / should / could tiers, cut lines |
| [decisions.md](decisions.md) | Every decision with its date, reason and the options we rejected |
| [later.md](later.md) | Postponed ideas and tools, with the reason |
| **experience/** | |
| [concept-and-map.md](experience/concept-and-map.md) | The two layers (Observatory, solar system) and what every object in space holds |
| [journey.md](experience/journey.md) | The visitor's path from first paint to landing, URLs, deep links, fallbacks |
| [content-model.md](experience/content-model.md) | Content types, fields, counts and placeholders |
| **features/** | One file per feature = one future Spec Kit spec |
| [01-plain-view.md](features/01-plain-view.md) | Foundation + the complete content site without 3D |
| [02-loading-and-hero.md](features/02-loading-and-hero.md) | Loading screen, Observatory hero, the black hole eating the name |
| [03-launch-and-flight.md](features/03-launch-and-flight.md) | Warp launch, the solar system, flying, autopilot, HUD |
| [04-landing-and-cards.md](features/04-landing-and-cards.md) | Landing, content cards, URLs per destination, deep links |
| [05-terminal.md](features/05-terminal.md) | The T4 front-panel console and its commands |
| [06-dev-null.md](features/06-dev-null.md) | The black hole destination, graveyard, feed the void, gravity trap |
| [07-now-nebula.md](features/07-now-nebula.md) | The nebula as the `/now` page |
| [08-ship-cursor.md](features/08-ship-cursor.md) | The retro-rocket mouse pointer |
| [09-real-time-sky.md](features/09-real-time-sky.md) | The visitor's real night sky in the Observatory |
| [10-sound.md](features/10-sound.md) | Ambient drone and sound effects, all made in code |
| [11-easter-egg.md](features/11-easter-egg.md) | Planet 404 |
| **design/** | |
| [art-direction.md](design/art-direction.md) | Retro poster look, palette P1 tokens, type, signature elements |
| [motion.md](design/motion.md) | Print physics, timing and easing tokens, every motion pick |
| [components.md](design/components.md) | Buttons, HUD, autopilot, cards, terminal console, loading, mobile controls |
| [world-3d.md](design/world-3d.md) | Code-first models, toon shading, outlines, layout, camera, device tiers |
| **engineering/** | |
| [architecture.md](engineering/architecture.md) | Static Next.js + persistent 3D canvas, routes, state, content pipeline |
| [stack.md](engineering/stack.md) | Libraries (decided and proposed) and why |
| [quality.md](engineering/quality.md) | Performance budgets, accessibility, SEO, privacy, testing, definition of done |
| [deployment.md](engineering/deployment.md) | Vercel now, AWS later |
| **explorations/** | Study pages: mood, design drafts, type & colour, terminal, motion |

## From docs to specs (Spec Kit + ECC)

The process is **Spec Kit** (GitHub) for spec → plan → tasks → implement, with **ECC** agents as helpers for review and testing. We do not use ECC's own planning flows (`prp-*`, `orch-*`) so there is only one planning system.

1. **Constitution** (once): `/speckit-constitution` from the principles in [vision.md](vision.md), the rules in [engineering/quality.md](engineering/quality.md), and the non-negotiables in [design/art-direction.md](design/art-direction.md) and [design/motion.md](design/motion.md). It makes tests mandatory, because Spec Kit only creates test tasks when asked.
2. **Per feature**, in [roadmap.md](roadmap.md) order, on its own branch (`NNN-feature-name`):

| Step | Who | Diego |
|---|---|---|
| `/speckit-specify` with the feature file from `features/` | Main session | – |
| `/speckit-clarify`; answers go back into the feature file and `decisions.md` | Main session | Answers questions, **approves the spec** |
| `/speckit-plan` with [architecture.md](engineering/architecture.md) and [stack.md](engineering/stack.md) as context | Main session | **Approves the plan** |
| `/speckit-tasks`, then `/speckit-analyze` to check spec, plan and tasks agree | Main session | – |
| `/speckit-implement`, tests first for logic | Main session | – |
| Review after each user story | `typescript-reviewer` + `react-reviewer`, in parallel | – |
| `/speckit-converge`, repeated with implement until it reports "Converged" | Main session | – |
| Final review | `code-reviewer`, `a11y-architect` and, for 3D, `performance-optimizer`, in parallel | – |
| Browser and axe tests | `e2e-runner` (Playwright, Chromium) | **Tries it and approves the commit** |

3. **What runs in parallel** ([D-033](decisions.md)):
   - **Reviewers:** yes. They only report; the main session makes the fixes.
   - **Builders:** at most two, and only for `[P]` tasks in separate folders (for example terminal, sky, sound).
   - **Tests:** one agent at a time, and only the tests a change touches. Ask before running the full browser matrix.
   - **Features:** one at a time.

Spec Kit 1.5.1 is set up in this repo (Claude skills, bash scripts). Run its command-line tool with `uvx --from specify-cli==1.5.1 specify …`.

## Conventions

- Dates are ISO (`2026-12-16`).
- Placeholder content is written in brackets: `[Project 1]`. Real content comes from Diego's CV and links before public launch.
- Tiers: **must** (v1 ships without it = not v1), **should** (planned for v1, first to cut), **could** (only if time allows).
- Every feature file ends with **Open questions**. Each has a default, so work never blocks on it.

## Open questions (project-wide)

| Question | Default until decided |
|---|---|
| Font A is the system UI font, so it looks different on Mac and Android. Ship a look-alike web font (e.g. Selawik) for the same look everywhere? | No: use the system stack (zero download). Revisit after the first deploy. |
| Domain name | Vercel's default domain until decided. |
| Star data and ambient sound | Made by us, no licensed assets ([D-030](decisions.md)); confirm in the plans for features 09 and 10. |
| Real content (projects, roles, extras, `/now`, `/dev/null`) | Placeholders for now ([D-031](decisions.md)); replace from the CV before public launch. |
