# Implementation Plan: Real Solar System, Landing + Cards

**Branch**: `004-landing-and-cards` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md) (approved 2026-12-23, after clarify D-089 to D-093)

**Status**: Approved by Diego, 2026-12-23 (recorded as D-094 to D-096; amended after the analysis by D-097)

## Summary

Replace feature 03's made-up system with the real one, then make every place in it land, show its content and have an address:
- the real planets, moons, belts, Earth, station, satellites, missions, comet and probes, where they are today;
- pointing at things: reticle, label, lit orbit;
- the F1 landing, the cards, take-off;
- addresses, Back and Forward, and shared links that print in.

The flight, the autopilot, the warp and the stage driver stay. The world, the range rules and the address rules are replaced. **US1, the real system, ships alone**, with Land still opening plain pages, and Diego flies it before anything else is built.

**The choices this plan settles**

| Choice | Decision | Details |
|---|---|---|
| Staying in budget | Low-poly spheres that read their colours from a small **paint grid built in code**; craft, moons and rocks instanced. Whole scene at most **80 objects and 140k triangles**. Tried against the study: same look, the start view falls from 145k to **84k triangles** and from 74 to 62 draw calls | [R1](./research.md) |
| Where the planets are | The study's orbital elements as pure functions. Checked against NASA's positions for five dates: at most **0.23° off**, Pluto 1.3°, the Moon's phase 0.2 days. No library | [R2](./research.md) |
| Two clocks | The device's date is read once, on arrival; everything after is time flown × rate. Tests set the date with Playwright's clock | [R3](./research.md) |
| Earth's continents | A 144×72 land map as text in the code, made once from Natural Earth: **0.5 KB**, no image, no dependency | [R4](./research.md) |
| Range, pointing, labels | The study's rules as pure functions, tested first | [R5](./research.md) |
| Landing | A pure timetable stepped by the stage driver. The card is readable about **2.1 s** after Land | [R6](./research.md) |
| Journey | Four new phases: printing, landing, landed, taking off. The last place asked for wins | [R7](./research.md) |
| Address and history | The journey settles, then the address follows: push on landing; on take-off, back to the flight or replace | [R8](./research.md), [routes](./contracts/routes.md) |
| Shared links | The page paints and stays while the 3D loads invisibly behind it, then the dots print the scene over the page. Any scroll, press or key keeps the page | [R9](./research.md) |
| Cards | The plain pages' own components in a dialog. **+30 KB** for formatted text: the whole world goes from 267 to about **310 KB of 4 MB** | [R10](./research.md), [landing-dom](./contracts/landing-dom.md) |
| Dependencies and page policy | **No change to either** | [R12](./research.md) |

**Three points Diego approved with the plan**

1. **The paint grid and the constitution.** Principle IV allows "small generated ramp textures" and no image textures. A paint grid is generated in code and small, but it isn't a ramp. This plan reads it as allowed (D-094).
2. **An 8-second limit on shared links.** Not in the spec: if the 3D isn't ready 8 s after it starts loading, the page stays and offers "Enter the universe". Otherwise, on a slow phone, the page could change under someone well into reading.
3. **One odd Back press.** After going *back* to a card and taking off from it, one Back press can appear to do nothing. Avoiding it needs a browser feature that many phones don't have yet.

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26

**Primary Dependencies**: as feature 03 (Next.js 16.5, React 19.3.1, three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, zustand 5.1.0, maath 0.10.8, detect-gpu 5.0.70, react-markdown 10). **No new dependencies**

**Storage**: nothing new on the device. `sp:last` stays; `/dev/null` in it no longer counts

**Testing**: Vitest + Testing Library; Playwright (Chromium, laptop and phone) with axe, `page.clock`, DevTools touch, three's devtools hook

**Target Platform**: current Chrome, Edge, Firefox and Safari, from 320 px wide; the universe needs WebGL2

**Project Type**: static website with a client-only 3D layer

**Performance Goals**:
- 60 fps laptop, 30+ fps mid-range phone; under 100 draw calls and 150k triangles in view.
- Card readable within 3 s of Land; a shared link's card within 2.5 s of its text on the test laptop.
- Whole world about 310 KB of 4 MB; hero about 247 KB of 1 MB; plain first loads unchanged.

**Constraints**: static export; nothing from another domain; the page policy unchanged; no model or image files; colours, timings and factors only from tokens; world distances in code

**Scale/Scope**: 9 planets and the Moon, 8 other moons, 6 missions (up to 8), about 25 destinations, 8 kinds of card, 29 address rules

## Constitution Check

*Checked before research and again after design. Result: passes, with one reading of principle IV that Diego confirmed (Complexity Tracking).*

| Principle | How this plan meets it |
|---|---|
| I. Content first | A shared link shows its page before anything else, and keeps it if the visitor is using it. Cards show the plain page's own components. Every failure leads to the plain page of the same address |
| II. Print physics | Built from the two studies and the UI kit (D-048, D-084 to D-087). S4, C1 and C2 from motion.md |
| III. One palette, one source | Paint grids use palette tokens; new timings and factors are tokens; missions and cards come only from `content/` |
| IV. Code-first 3D | Every body built in code; no model or image files. Paint grids are small generated tables: see Complexity Tracking. One scene mounted at a time, freed when it unmounts |
| V. Budgets are features | Measured before deciding (R1, R4, R10). A unit test fails over 80 objects or 140k triangles; a browser test reads the real views |
| VI. Motion is optional | Cuts and 250 ms fades for swoops, cards and S4; still camera while landed; the switch applies at once |
| VII. Every metaphor earns its place | Every destination maps to content. Bodies without a mission are the real system's scenery, asked for in D-084, with a note |
| VIII. Privacy | The date comes from the device's clock; no location, nothing stored, nothing sent. Natural Earth's data is in the code |
| IX. Tests are required | Pure logic first, against published positions; each story gets browser tests at both sizes with axe |
| X. Phones | Sheet, swipe, two-tap pointing, share sheet, low tier: all in the same stories |

**Technical constraints**: static export, pnpm only, English only and the page policy all hold.

## Project Structure

### Documentation (this feature)

```text
specs/004-landing-and-cards/
├── spec.md              what we build (approved)
├── plan.md              this file
├── research.md          decisions, with measurements
├── data-model.md        bodies, clocks, missions, destinations, pointing, framing, journey, arrival, card, tokens
├── contracts/
│   ├── routes.md        the journey and the address: every rule (replaces feature 03's)
│   ├── landing-dom.md   reticle, labels, cards, focus, announcements
│   ├── world.md         the map, names tests can read, limits
│   └── commands.md      content check, size check, the land map script
├── quickstart.md        how to prove it works
└── tasks.md             next step, /speckit-tasks
```

### Source Code (repository root)

```text
content/                     moons → instruments; check.ts + V13; colophon.ts + the solar system section
scripts/earth-land.ts        NEW: makes the land map from Natural Earth (run by hand)
src/
├── lib/
│   ├── destinations.ts      + landablePaths()
│   └── missions.ts          NEW: body, craft and kicker per project (pure; plain pages and the System)
├── state/
│   ├── journey-store.ts     + printing, landing, landed, takingOff; at, wanted, printedIn, …
│   ├── mode-store.ts        + arrival
│   └── start-decision.ts    + 'arrive'
├── plain/
│   ├── boot-script.ts       + data-touched
│   ├── universe-gate.tsx    + mounts invisible but full size for an arrival; the paths come from the layout
│   ├── enter-universe.tsx   + arrives at this page's destination; counts up while loading
│   └── switch-view.ts       "try again" and Enter stay on this address
├── ui/cards/                heading levels as a setting; instruments; role panel split from the role list
└── universe/
    ├── universe.tsx         split: address handling moves to address.ts; System as first scene
    ├── print-in.ts          NEW: S4 on the warp's 2D canvas
    ├── logic/               NEW ephemeris, clocks, scale, start, missions (placing), pointing, label-place, reticle,
    │                        landing, address; REWRITTEN world, range; orbits removed
    └── system/
        ├── bodies.ts, paint.ts, earth-land.ts, earth.ts, planets.ts, moon.ts, station.ts, satellites.ts,
        │   craft.ts, belts.ts, comet.ts, probes.ts, black-hole.ts, orbit-lines.ts     (from the study)
        ├── scene.tsx        + landing camera, pointing, occluders
        ├── hud/             + reticle, label, scenery note, newest ring; Land (E) as today
        └── card/            NEW: dialog, one body per kind, role tabs, share, transmission
tokens/motion.json           + land, takeOff, printIn, transmission, landing, framing, pointing, clocks, …
tests/                       unit, component and e2e as listed in quickstart.md
```

Feature 03's `ring.ts`, `beacon.ts`, `nebula.ts` and the made-up planets are deleted.

**Structure Decision**: feature 03's folders. `universe.tsx` is already over 1,000 lines, so its address handling moves out before the new rules go in. Mission names live in `src/lib/` because the plain project page needs them without any 3D code.

## How it works

```text
System mounts ─ date read once ─► clocks ─► positions ─► bodies, craft, belts, comet
flying, each frame
  input or autopilot → flight → clocks → range → pointing → camera → labels → draw
E | Land | pick | click | second tap ─► (autopilot) ─► landing 2.2 s
     0.72 of it: card opens, focus on its heading, push(address)
landed: slow orbit, follows the body
Take off | Esc | swipe ─► card closes ─► taking off 1.3 s ─► flying beside it, back() or replace('/system')
Back / Forward ─► wanted = address ─► take off → short flight → land (only for the last one asked)

shared link: page paints ─► device check ─► load, invisible ─► first frame
     touched, or 8 s passed? ─ yes ─► the page stays, "Enter the universe"
                              └ no ─► S4: dots print the scene over the page (1 s) ─► landed, card open
any failure ─► the plain page of this address, notice, "try again"
```

## Build order

`/speckit-tasks` turns this into steps.

1. **Docs and tokens:** record D-094 to D-096 and update the docs (below); add the tokens.
2. **Foundation, test-first:** ephemeris, clocks, scale, missions, world, range; the land map; the content rename, V13, the plain pages' wording and the colophon.
3. **US1, the real system:** paint grids and bodies from the study, Earth, near-Earth objects, missions, belts, comet, probes, black hole; scenery notes; the start beside Earth; the /dev/null stand-in; the budget test. Autopilot and Land work as in feature 03. **Diego flies it on the preview and approves it before step 4.**
4. **US2, landing and cards:** the journey phases and the landing timetable; the address handling moved out of `universe.tsx` with feature 03's tests still green; the camera; the dialog and its eight bodies; take-off; Next mission, Share, transmission. Landing already pushes its address here.
5. **US3, addresses:** the rest of the routes contract: Back and Forward, the start decision, the invisible mount, S4, "Enter the universe" on the page.
6. **US4, pointing:** reticle, labels, lit orbits, two taps on a phone, the stretch near the black hole. Clicks fly and land from step 4.
7. **Final reviews:** code, accessibility and performance reviewers; budget and memory checks; real devices; the full Playwright run with Diego's OK; converge.

**Expected hard tasks** (`xhigh`): the paint grids and Earth, the landing camera's sides and occluders, the address rules, the invisible mount and S4.

## Needed from Diego

| When | What |
|---|---|
| Step 3 | Fly the real system on the preview (needs an OK to push) |
| Step 5 | Try landing, the cards and a shared link on a laptop and a phone |
| Step 7 | Frame rate on the Android phone; OK the full Playwright run; approve the feature |

## Docs to update after approval

| Doc | Change |
|---|---|
| `decisions.md` | **D-094** how the real system is drawn: paint grids and the reading of principle IV, the land map as text, elements in code, the date read once, angles near Earth measured from the sun, 80 objects and 140k triangles. **D-095** landing, cards and the address: the four phases, push when the card opens, back or replace on take-off, the plain components in the System's chunk; replaces D-081's rules for Land. **D-096** arriving by address: the invisible mount, what counts as using the page, the 8 s limit, S4 over the page, "Enter the universe" loading in place |
| `engineering/architecture.md` | Loading strategy: arrivals. Journey phases and names. URL and world sync: the new contract instead of feature 03's |
| `engineering/quality.md` | `check:size`'s two new failures; the date in tests |
| `design/world-3d.md` | Paint grids, the measured budgets and the 80-object target; the Moon's phase on the local clock |
| `design/motion.md` | The new tokens; S4 drawn over the page |
| `experience/content-model.md` | Rule V13 |
| `features/04-landing-and-cards.md` | The 8 s limit, "Enter the universe" counting up, "Start from the beginning" on the Observatory button |
| `specs/004-landing-and-cards/spec.md` | FR-032: the 8 s limit. Edge case: same-date projects keep the site's project order (by title) |
| `.claude/skills/r3f-scene/SKILL.md` | Paint grids, dates in tests, the landing timetable |

## Risks

| Risk | What we do |
|---|---|
| The high tier lands on the triangle limit | The port starts with coarser big bodies; the unit test counts every tier from the first body on |
| `universe.tsx` breaks while its address handling moves | Its own task and commit, no behaviour change, with feature 03's route tests green before and after |
| A shared link's 3D work slows down the page being read | It starts only after the first paint, at idle. Lighthouse on a project page before and after (LCP under 2.0 s) |
| The page changes under someone who is reading but not touching it | The card has the same text, focus goes to its heading, and the 8 s limit |
| Copying the 3D canvas each frame is slow on a phone | It lasts 1 s and can run at half resolution, since the dots are coarse. Checked on the Android phone in step 5 |
| Fast Back presses while the router is still moving | One address change at a time and one `wanted`; a browser test presses Back three times quickly |
| The plain page and the card differ in some detail | The same components, and a test compares the text of every destination |
| Planet positions change what tests see from day to day | The shared test setup sets the date; no test reads the real one |
| A rule holds today and breaks on another date, as the start point did with Mars | Rules that depend on positions are unit-tested over many dates, the start over every day for 20 years (R14) |
| Plain-page tests start the 3D once addresses can (US3) | A shared helper remembers plain view for them; only the arrival spec lets it start |

## Complexity Tracking

| Point | Why it is needed | Simpler option rejected because |
|---|---|---|
| Paint grids: small generated colour tables, where principle IV names only "ramp textures" | Real continents and banded planets on a third of the triangles | Finer spheres with a colour per triangle reach 145k triangles in the start view, at the edge of the budget; coarser ones lose the coastlines. Diego confirmed the reading in D-094; the constitution's text doesn't change |
