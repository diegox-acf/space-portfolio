# Space Portfolio · docs

The official documentation for Diego's explorable space portfolio: a calm **Observatory** landing where a black hole eats his name, a **Launch** into the real solar system in a retro-poster style, where his projects are space missions, and a 70s **terminal** for those who prefer typing.

## Source of truth

**This `docs/` folder is the source of truth.** Everything else is derived from it.

- Spec Kit's working files live **outside** `docs/`: `.specify/` (constitution, templates) and `specs/NNN-feature/` (spec, plan, tasks). They are generated from these docs, one feature at a time.
- If a spec, plan or task disagrees with a doc here, **the doc wins**. To change a decision: update `decisions.md` and the affected doc first, then update or regenerate the spec.
- `explorations/` holds the interactive study pages and the feature mocks. The options Diego picked are the design base: build from their exact values ([D-048](decisions.md)). `decisions.md` and `design/` describe them in words.

## Status

| Phase | State |
|---|---|
| Exploration (ideas, studies, picks) | Done · 2026-12-16 |
| Docs (this folder) | v1 written · 2026-12-16 |
| Setup (folder, git repo, Claude tooling, stack review, Spec Kit init) | Done · 2026-12-17 |
| Constitution (v1.0.2, approved by Diego; its sound rule reworded with D-150 and D-165) | Done · 2026-12-17 |
| Build (features 01 → 11, 13, 14, then 12; one Spec Kit spec each) | Feature 01: approved and merged (PR #1) · 2026-12-19. Feature 02: spec and plan approved (D-055 to D-062); loading and hero built (US1, US2) with the hero review changes (D-063 to D-066); second look built (D-067, D-068); third and fourth looks built (D-069 to D-072, Phase 11); hero approved (T045) · 2026-12-21; switching, failure and depth built (US3 to US5); feature approved by Diego and checked on his devices · 2026-12-21; merged (PR #3) · 2026-12-22. Feature 03: started · 2026-12-22; spec and plan approved (D-073 to D-082); warp, system, autopilot, flight, cameras and Continue flight built (US1 to US4) with the final review picks (D-083); feature approved by Diego and checked on his devices · 2026-12-23; merged (PR #4) · 2026-12-23. Feature 04: started; real solar system picked (D-084 to D-088); spec and plan approved (D-089 to D-097) · 2026-12-23; the real system, landing, cards, addresses and pointing built (US1 to US4, D-098, D-099); feature approved by Diego and merged (PR #5) · 2026-12-25. Feature 05: started; look picked and spec approved (D-100 to D-108); plan approved (D-109 to D-112) · 2026-12-25; the console, `open`, the phone layout and the fun commands built (US1 to US4, D-113 to D-115); feature approved by Diego, checked on real devices and merged (PR #6) · 2026-12-26. Feature 06: started; look picked and spec approved (D-116 to D-118); planned (D-119 to D-121); the trip, feeding, the trap and the terminal's `echo` built (US1 to US4); feature approved by Diego, checked on his devices and merged (PR #9) · 2026-12-26. Feature 07: started; look picked and spec approved (D-123 to D-125) · 2026-12-26; planned (D-126 to D-129); the comet, its card, the stamp and the message built (US1 to US3, D-130); feature approved by Diego and merged (PR #10) · 2026-12-27. Feature 08: started; look picked and spec approved (D-131 to D-133); planned (D-134 to D-136) · 2026-12-27; the rocket, its switch, the pointer in space, Settings and the launch built (US1 to US4), reviewed (D-137); feature approved by Diego and merged (PR #11) · 2026-12-28. Feature 09: started; its own screen, look picked and spec approved (D-138 to D-140); planned (D-141 to D-145); the way in, the sky, its page, looking around, the skills, the exact location, the terminal and the autopilot built (US1 to US6) and measured · 2026-12-28; feature approved by Diego and merged (PR #13) · 2026-12-29. Feature 10: how it sounds picked, spec and plan approved, analysis fixes made (D-146 to D-150) · 2026-12-29; the trip, the mute button, the terminal and the black hole built (US1, US2) and measured; the first half approved by Diego on the preview · 2026-12-30; feature approved by Diego and merged (PR #14) · 2026-12-31. Feature 11: started; looks picked, spec and plan approved (D-151 to D-157) · 2026-12-31; the planet, lost in space and the terminal built (US1 to US3, D-158, D-159), the first two approved by Diego on the preview; feature approved by Diego and merged (PR #16) · 2027-01-01. Polish round, steps 1 and 2 (D-160 to D-170): merged (PR #18, PR #19) · 2027-01-02. Feature 13: started; looks picked, spec and plan approved (D-171 to D-184) · 2027-01-02 |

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
| [04-landing-and-cards.md](features/04-landing-and-cards.md) | The real solar system, landing, content cards, URLs per destination, deep links |
| [05-terminal.md](features/05-terminal.md) | The T4 front-panel console and its commands |
| [06-dev-null.md](features/06-dev-null.md) | The black hole destination, graveyard, feed the void, gravity trap |
| [07-now-comet.md](features/07-now-comet.md) | A comet passing through as the `/now` page |
| [08-ship-cursor.md](features/08-ship-cursor.md) | The retro-rocket mouse pointer |
| [09-real-time-sky.md](features/09-real-time-sky.md) | The visitor's real night sky, on its own screen at `/sky` |
| [10-sound.md](features/10-sound.md) | Slow chords and sounds of paper and stamps, all made in code |
| [11-easter-egg.md](features/11-easter-egg.md) | Planet 404, which is Planet Nine |
| [13-phones-and-flight.md](features/13-phones-and-flight.md) | One menu, a joystick, and a fair chance at the black hole and Planet 404 |
| [12-launch.md](features/12-launch.md) | Real content, final checks, domain, README, public launch |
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
| [sdd-workflow.md](engineering/sdd-workflow.md) | How a feature goes from doc to code, and how to handle changes halfway |
| **explorations/** | Study pages: mood, design drafts, type & colour, terminal, motion |

## From docs to specs (Spec Kit + ECC)

The process is **Spec Kit** (GitHub) for spec → plan → tasks → implement, with **ECC** agents as helpers for review and testing. We do not use ECC's own planning flows (`prp-*`, `orch-*`) so there is only one planning system.

**[engineering/sdd-workflow.md](engineering/sdd-workflow.md) describes the whole process:** the steps and who does each one, when Diego approves, what runs in parallel, and what to do when something changes halfway through a feature.

In short: feature doc → spec → plan → tasks → code → converge → review → merge. Diego approves the spec, the plan and the finished feature.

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
| Star data and ambient sound | Star data: settled, from Wikidata, public domain ([D-141](decisions.md)). Sound: settled, made by us in code, no licensed assets ([D-030](decisions.md), [D-146](decisions.md)). |
| Real content (projects, roles, extras, `/now`, `/dev/null`) | Placeholders for now ([D-031](decisions.md)); replace from the CV before public launch. |
