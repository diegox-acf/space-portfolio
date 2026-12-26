# Implementation Plan: Terminal

**Branch**: `005-terminal` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md) (approved 2026-12-25, after clarify D-104 to D-108)

**Status**: Approved by Diego, 2026-12-25 (recorded as D-109 to D-111; amended after the analysis by D-112)

## Summary

A 1970s console that opens over any page or scene. With `ls`, `cd` and `cat` it reads the whole site as text, and with `open` it takes the visitor there. It downloads on the first press and leaves everything behind it untouched when it closes.

It ends the Terminal stand-ins of features 02 to 04, where the button opened the plain map. The flight, the journey's phases and feature 04's address rules stay, except rule 14, which described that stand-in.

**The choices this plan settles**

| Choice | Decision | Details |
|---|---|---|
| Download | One lazy script, one stylesheet, one font, on the first press. **About 36 KB of 60 KB**; pages grow by about 1.5 KB. Tried on a real build: no page mentions the files | [R1](./research.md) |
| Back closes it | One extra history step at the same address. **Tried in a browser** on a plain page, in flight and on a card: feature 04's rules hold | [R2](./research.md), [overlay](./contracts/overlay.md) |
| Over everything | The browser's own modal dialog, so nothing behind it can be reached | [R3](./research.md) |
| Pausing | The frame driver stops while it is open; the journey doesn't change; an open card turns invisible and keeps its place | [R4](./research.md) |
| `open` | The universe offers a small "port"; it reuses Continue flight, the autopilot and Next mission. The history step goes first | [R5](./research.md) |
| `cat` | Built from the same content and labels as the cards. A small Markdown reader of our own instead of the 30 KB library. A test compares every place with its page | [R6](./research.md) |
| Text | The browser wraps it; our code decides columns, drawings, MORE and the reading place | [R7](./research.md) |
| Phone's keyboard | Focus starts on the text, so it stays closed; the console follows the visible height | [R11](./research.md) |
| Dependencies and page policy | **No change to either** | [R14](./research.md) |

**Four points Diego approved with the plan**

1. **Amber colours, for the terminal's screen only.** The picked console has amber text, a soft glow and scan lines, while the art rules allow only the site's palette and no glow. The colours get their own file, which only the terminal loads. The dim amber is slightly lighter than in the study, so it stays readable under the scan lines ([R9](./research.md)).
2. **What the history step costs.** Forward does nothing after the terminal closes, and opening it forgets any page that Forward could have reached, as following a link does ([R2](./research.md)).
3. **The VT323 font file goes into the repo** with its licence, credited in the colophon ([R10](./research.md)).
4. **"Wrapping" in FR-031.** The spec lists it among the logic with unit tests. The browser does the wrapping here, because screen readers then get whole sentences and a resize wraps the text again. Unit tests cover the columns, drawings and reading place; browser tests check that nothing is cut ([R7](./research.md)).

## Technical Context

**Language/Version**: TypeScript 6.0.3 (strict), Node 26

**Primary Dependencies**: as feature 04 (Next.js 16.5.2, React 19.3.1, zustand 5.1.0; the terminal uses no 3D library). **No new dependencies.** One new file from outside: the VT323 font

**Storage**: nothing on the device. The session lives in memory until the page is reloaded

**Testing**: Vitest + Testing Library; Playwright (Chromium, laptop and phone) with axe

**Target Platform**: current Chrome, Edge, Firefox and Safari, from 320 px wide; with or without WebGL2

**Project Type**: static website with a client-only 3D layer

**Performance Goals**:
- Ready to type within 1.5 s of the first press, 1 s later in the visit.
- `open`: card readable within 7 s in flight (5.7 s estimated), plain page within 2 s.
- No 3D frames drawn while it is open.

**Constraints**: static export; nothing from another domain; page policy unchanged; terminal at most 60 KB with its font, 0 KB before the first press; plain first load under 150 KB (130 KB today); colours, sizes and timings only from tokens

**Scale/Scope**: 17 commands, 20 places today, 4 folders, 2 layouts, 19 opening, closing and travelling rules

## Constitution Check

*Checked before research and again after design. Result: passes with one exception, to principles II and III, that Diego approved (D-109, Complexity Tracking).*

| Principle | How this plan meets it |
|---|---|
| I. Content first | A complete text way through the site. Every failure leads to the plain map, and the pages never depend on it |
| II. Print physics | Built from the picked study (S2, P2, T1, L3, M2) with its values. **Exception:** glow, scan lines and gloss on the screen |
| III. One palette, one source | Housing, panel and chips use P1. **Exception:** the screen's ambers, as tokens in a file of their own. Text and labels come only from `content/` and the shared labels |
| IV. Code-first 3D | No 3D here. Its drawings are characters, made in code |
| V. Budgets are features | Measured before deciding; `check:size` fails over 60 KB or if anything loads up front |
| VI. Motion is optional | Fades of 250 ms, texts at once, the disk still; the switch applies at once |
| VII. Every metaphor earns its place | Folders are the site's own addresses; lamps show real state; every command reads, travels or is a joke the feature doc asked for |
| VIII. Privacy | Nothing typed is sent or stored; the font is on the site; no request while typing |
| IX. Tests are required | Pure logic first; every place compared with its page; browser tests at both sizes with axe |
| X. Phones | A layout of its own, usable without typing; the keyboard only when asked for |

**Technical constraints**: static export, pnpm only, English only and the page policy all hold.

## Project Structure

### Documentation (this feature)

```text
specs/005-terminal/
├── spec.md              what we build (approved)
├── plan.md              this file
├── research.md          decisions, with measurements
├── data-model.md        state, session, blocks, file system, commands, place text, lamps, tokens
├── contracts/
│   ├── overlay.md       opening, closing, Back, travelling, the failure notice
│   ├── shell.md         commands, messages, boot log, keys, chips
│   ├── terminal-dom.md  structure, focus, layouts, motion
│   └── commands.md      tokens, size check, lint
├── quickstart.md        how to prove it works
└── tasks.md             next step, /speckit-tasks
```

### Source Code (repository root)

```text
tokens/terminal.json         NEW: the screen's colours, sizes, times and limits
content/colophon.ts          + VT323 and its licence
scripts/                     tokens.ts + the new file; check-size.ts + the terminal
app/layout.tsx               + the host
app/globals.css              + the header button, the failure notice, the page and the card while it is open
src/
├── lib/
│   ├── labels.ts            NEW: kinds, levels, categories, section and link names (from the cards)
│   └── where.ts             NEW: where each place lives (from universe/logic/world.ts)
├── state/terminal-store.ts  NEW: phase, failed, port
├── plain/
│   ├── terminal-host.tsx    NEW: shortcut, lazy load, history step, focus return, failure notice
│   ├── terminal-button.tsx  NEW: >_ for the header
│   ├── site-header.tsx      + the button
│   └── home/hero-actions.tsx   Terminal becomes a button
├── universe/
│   ├── universe.tsx         + registers the port; idle while the terminal is open
│   ├── terminal-port.ts     NEW: how the universe answers the terminal
│   ├── address.ts           + says when the address is at rest
│   ├── input/keys.ts        + the backtick
│   └── system/hud/hud.tsx   Terminal opens it; backtick in the flight area; the card can turn invisible
└── terminal/                NEW, loaded on the first press
    ├── parse.ts, tree.ts, commands.ts, place-text.ts, markdown.ts, complete.ts, chips.ts,
    │   session.ts, lamps.ts, drawings.ts, fit.ts                       pure logic, tested first
    ├── console.tsx, output.tsx, command-line.tsx, chip-row.tsx, panel.tsx   the console
    ├── use-visible-height.ts                                           the phone's keyboard
    ├── use-screen.ts, use-boot.ts, use-show.ts, use-media.ts           columns and scrolling, the boot log, what moves
    └── terminal.css, vt323.woff2, VT323-OFL.txt
tests/                       unit, component and e2e as listed in quickstart.md
```

**Structure Decision**: the terminal gets its own folder beside `plain/` and `universe/`, because it runs over both and belongs to neither. It may import `content/`, `src/lib/`, `src/ui/` and `src/state/`, never `src/universe/`.

## How it works

```text
>_ | Ctrl+` | ` in flight ─► may it open? ─ no ─► nothing
                                └ yes ─► first time: load script, styles, font ─ fails ─► notice, "Open the map"
open: + history step · 3D idle · page locked · card invisible · keys let go · dialog on top · focus inside
  line ─► parse ─► run (pure) ─► text on screen + at most one effect
close: exit | Esc | Off | shortcut ─► history.back() ─┐
       browser Back ──────────────────────────────────┴► power off ─► 3D goes on · card back · focus back
open <place>: print ─► power off, step removed, still paused ─► port.go(path)
     hero: crossfade, fly, land · flight: fly, land · card: take off, fly, land · /dev/null: its page
     no port, or it says no ─► the plain page, focus on its heading
```

## Build order

`/speckit-tasks` turns this into steps.

1. **Docs and tokens:** record the decisions and update the docs (below); the terminal's tokens, the font and the size check.
2. **Foundation, test-first:** the shared labels move out of the cards, with no change on any page; command reading, folders, place text and session; the store, the host, the history step and the three `>_` buttons, with a bare console.
3. **US1, reading on a laptop:** the S2 console, power-on, boot log, `help`, `ls`, `cd`, `cat`, MORE, history, lamps, closing in every way.
4. **US2, travelling:** the port and `open` from everywhere.
5. **US3, the phone:** the P2 layout, chips, keyboard, landscape. **Diego tries it on the preview, on a laptop and a phone.**
6. **US4, the fun commands:** `plot`, `patch`, `sudo`, `rm -rf /`, `echo`, `reboot` and the rest; Tab.
7. **Final reviews:** code, accessibility and performance reviewers; memory check; real devices; the full Playwright run with Diego's OK; converge.

**Expected hard tasks** (`xhigh`): the host with its history step, `open` from every state, the phone's keyboard and layout.

## Needed from Diego

| When | What |
|---|---|
| Step 5 | Try it on the preview, on a laptop and a phone with its own keyboard (needs an OK to push) |
| Step 7 | A short check on both devices; OK the full Playwright run; approve the feature |

## Docs to update after approval

| Doc | Change |
|---|---|
| `decisions.md` | **D-109** the amber screen's exception to the palette and glow rules, for the terminal only. **D-110** the terminal over the site: the history step and what it costs, the pause, travelling through the universe's own ways; ends the stand-ins of D-056 and D-081, replaces feature 04's rule 14. **D-111** how it is built: on demand within 60 KB, our own Markdown reader, the browser wraps, VT323 in the repo |
| `design/art-direction.md` | The exception next to "No colours outside P1", with the ambers |
| `design/components.md` | Terminal: sizes S2 and P2, the lighter dim amber, focus on touch, the header button |
| `design/motion.md` | The terminal's times |
| `engineering/architecture.md` | `src/terminal/` and its import rule; the lazy load; Terminal no longer parks; the port |
| `engineering/quality.md` | The size check's new line; "wrapping" as in point 4 |
| `engineering/stack.md` | VT323: file, version, licence |
| `features/05-terminal.md` | Links to the new decisions; the messages in shell.md |
| `specs/005-terminal/spec.md` | FR-031: what "wrapping" covers |
| `specs/004-landing-and-cards/contracts/routes.md` | Rule 14 points to overlay.md |

## Risks

| Risk | What we do |
|---|---|
| Back, Forward and landings already have many rules | Measured first; the step is always gone before anything travels; browser tests for every row of overlay.md |
| A left-over step after a reload hasn't been tried | The first browser test in step 2, before anything is built on it |
| Real phone keyboards differ, and tests can't open one | Tests fake the visible height; Diego checks a real phone in step 5, before the last story |
| `cat` and a page drift apart when content changes | The test compares every place, so CI names the one that differs |
| Moving the labels changes a card or page | Its own commit, with the existing card and page tests green before and after |
| Amber text under scan lines | Contrast computed for both cases; the token check fails under 4.5:1 |
| The home page is near its 150 KB limit | The host stays about 1.5 KB; the size check fails if more slips in |

## Complexity Tracking

| Point | Why it is needed | Simpler option rejected because |
|---|---|---|
| Amber text, glow, scan lines and gloss on the terminal's screen, where principle II allows only P1 colours and no glow or gloss, and III one palette | It is the console Diego picked twice from renders (D-014, D-101), and a screen that glows is what makes it read as a 1970s monitor | P1's `sun` on `void` without glow is readable, but it isn't the picked look. Adding the ambers to P1 would open them to the whole site. The exception stays in the terminal's own files; the constitution's text doesn't change |
