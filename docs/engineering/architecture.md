# Architecture

## Overview

A **static Next.js site** (App Router, `output: 'export'`). Every route is a real HTML page with its content (plain view). The **3D universe is a client-side layer** mounted once in the root layout, so it persists across route changes, and it only loads when the device can run it and the visitor hasn't chosen plain view.

```
                 ┌───────────────────────────── root layout ─────────────────────────────┐
 static HTML ──► │  <PlainContent/>  (the route's page: real content, always in the DOM) │
 per route       │                                                                       │
                 │  <Universe/>  (client only, lazy)                                      │
                 │    ├── <Canvas>  persistent R3F canvas                                 │
                 │    │     └── <ObservatoryScene/> | <SystemScene/>   one at a time      │
                 │    └── DOM overlay: HUD · autopilot · cards · loading · prompts       │
                 │                                                                       │
                 │  <Terminal/>    (lazy, on demand, works in both modes)                 │
                 │  <ShipCursor/>  (fine pointers only)                                   │
                 └───────────────────────────────────────────────────────────────────────┘
```

On the home page in universe mode, the Observatory hero is the whole page; the sections show only in plain view ([D-172](../decisions.md)). On destinations (feature 04), the plain content is visually replaced by the canvas and cards but stays in the DOM (screen readers and search engines read it). In plain mode the universe is never downloaded.

## Routes

| Route | Plain page | Universe |
|---|---|---|
| `/` | Home with all sections | Observatory hero only ([D-172](../decisions.md)); with a section in the address, the plain page, and the universe is unloaded ([D-181](../decisions.md)) |
| `/system` | Map as a list | Free flight, no card |
| `/sky` | What is up tonight, as text | Tonight's sky, on its own screen ([D-138](../decisions.md)) |
| `/about` | About | Landed on the sun |
| `/stack` | Stack | Landed at the satellites around Earth |
| `/experience` | Mission log | Landed at the station |
| `/contact` | Contact | Landed on Earth ([D-086](../decisions.md)) |
| `/projects/[slug]` | Project | Landed at the mission (its craft and body) |
| `/experiments/[slug]` | Experiment | Landed on the asteroid |
| `/extras/[slug]` | Extra | Landed on the probe |
| `/now` | Now | Landed at the comet |
| `/dev/null` | Graveyard | Landed at the black hole, after a short warp ([D-119](../decisions.md)) |
| `/colophon` | How the site is built | None: always a plain page (the terminal prints the same text) |
| `/projects`, `/experiments`, `/extras` | Forward to that section of the home page | The same forward ([D-093](../decisions.md)) |
| not found (`404.html`) | Planet 404 poster | Planet 404 |

Dynamic segments are generated at build time (`generateStaticParams`) from the content layer.

## Modes and state

**Mode:** `plain` | `universe`. Chosen from capability + the visitor's stored choice. Switching plays S3.

**Universe state machine** (one place, in the store):

```
loading → hero → warping → flying ⇄ approaching ⇄ landing → landed → takingOff → flying
hero ⇄ (turning) ⇄ sky               flying → returning → sky         address → printing → sky
hero ⇄ (returning) ⇄ flying          address → printing → landed          any → trapped → flying
terminal is an overlay flag, not a state
```

**Store (zustand), sliced:**

| Slice | Holds |
|---|---|
| `mode` | plain / universe, device tier, reduced motion, pointer type |
| `journey` | state machine value, current scene, current and previous destination. Feature 03: `src/state/journey-store.ts` holds scene, phase (`hero`, `warping`, `flying`, `approaching`, `returning`, `parked`), camera view, autopilot, in range and last destination ([D-080](../decisions.md)). Feature 04 adds the phases `printing`, `landing`, `landed` and `takingOff`, where the visit is landed, and the last place asked for ([D-095](../decisions.md)). Feature 11 adds `outside`: beyond the edge, and whether the ship got through or came by a wrong address ([D-155](../decisions.md), [D-156](../decisions.md)) |
| `flight` | ship position/velocity (kept outside React renders; read in `useFrame`) |
| `ui` | card open. The terminal's open flag has its own small store (`src/state/terminal-store.ts`), and the universe registers there how `open` travels ([D-110](../decisions.md)). From feature 03, the autopilot and the first-flight hint live in the journey store ([D-080](../decisions.md)) |
| `pointer` | what the universe and the ship cursor tell each other: ship in sight, reticle, warp, a pulling black hole, the rocket handed to the launch. `src/state/pointer-store.ts` is the only place they meet ([D-134](../decisions.md)) |
| `prefs` | muted (`sp:muted`, `src/state/sound.ts`), ship cursor on (`sp:cursor`, `src/plain/cursor-preference.ts`), plain view chosen, reduced motion chosen (persisted) |
| `progress` | Planet 404 found (persisted, `src/state/found-404.ts`). From feature 03, the last destination lives in the journey store (`sp:last`) |

Hot per-frame data (ship transform, pointer) lives in refs or transient store reads, never in React state.

**One stage driver ([D-080](../decisions.md)):** the universe component owns the canvas's only frame loop. The mounted scene registers its frame; the driver also draws the warp, then calls `advance()`. The HUD (React DOM) renders outside the `aria-hidden` layer ([D-082](../decisions.md)). From feature 13 on, what moves by itself counts on a second clock, which waits while "Pause moving details" is on ([D-183](../decisions.md)).

## URL ⇄ world sync

- Landing → `router.push(route)` when the card opens (the page changes under the flight; the layout and canvas persist). Taking off → back to the `/system` behind it, or `/system` replaces the card's address ([D-095](../decisions.md)). All rules: `specs/004-landing-and-cards/contracts/routes.md`.
- Route change from outside (Back or Forward) → the store sees the new destination → autopilot hop + landing.
- Terminal `open` in the universe works the other way round: the ship goes first, as an autopilot pick, and the address follows when the card opens. On a plain page it is a link ([D-110](../decisions.md)).
- First load on a destination route → the plain page, then the deep link path (S4 print-in, mount in orbit), unless the visitor has started to use the page or loading took over 8 s ([D-091](../decisions.md), [D-096](../decisions.md)).
- A link followed from plain content stays plain ([D-092](../decisions.md)).
- **Feature 03 ([D-081](../decisions.md)):** the journey decides the scene and the address follows. Launch pushes `/system` at the warp's swap point; `/` while the System shows plays the return; the Terminal stand-in **parks** the flight (hidden, paused) until feature 05 (which opens the real one over the flight instead, [D-110](../decisions.md)), and `/dev/null` until feature 06 ([D-090](../decisions.md)); arriving at `/system` through history or a link never launches on its own.

## Content pipeline

```
content/*.ts  ──(zod validation at build)──►  typed content
      │                                         │
      ├──► plain pages (server components)       ├──► world layout (orbit order, sizes)
      ├──► terminal file system                  ├──► autopilot menu
      └──► sitemap, metadata, JSON-LD            └──► sky constellations
```

## Tokens pipeline

`tokens/palette.json` + `tokens/motion.json` + `tokens/layout.json` (spacing, text sizes, borders, breakpoint) → `pnpm tokens` generates the CSS custom properties, the Tailwind theme and typed TS constants in `tokens/generated/` (committed; a test fails if they are stale). Tailwind's default theme is removed, so only these values exist. The same tokens feed the 3D materials and GSAP easings.

## Loading strategy

1. HTML + critical CSS (plain content) paint first. The head script sets a provisional `data-view` from `sp:view` and a cheap WebGL2 check, so the hero stage causes no layout shift ([D-062](../decisions.md)).
2. After the browser reports the first paint of the page's text, at idle: the capability chunk (WebGL2, detect-gpu with self-hosted data, connection) decides → if universe, the loader streams the files listed in `universe/files.json` (written by the finalize step) for real byte progress, then imports the R3F chunk + Observatory from the browser cache ([D-062](../decisions.md)).
3. While the hero is showing (idle, once ready): `import()` the System scene chunk (marker `sp:system-entry`); it only defines functions, so nothing is built until Launch. The finalize step lists its files as a `system` group in `universe/files.json`, and `check:size` adds them to the whole-world line ([D-080](../decisions.md)).
4. On a destination's address or `/system` ([D-096](../decisions.md)): the page paints and stays; after the same check, the hero's and the System's files load, and the layer mounts invisible but full size with the System as its first scene. S4 plays after its first frame. The System's chunk also holds the cards, which reuse `src/ui/cards/` ([D-095](../decisions.md)).
5. On demand: terminal chunk + VT323 font, on the first press of `>_` and at most 60 KB ([D-111](../decisions.md)); the ship cursor after the first paint, only where there is a mouse, at most 8 KB ([D-134](../decisions.md)); the sounds once the universe shows and the browser is idle, never for a visitor who muted the site, at most 10 KB, with the audio output created in the first click ([D-148](../decisions.md)); the real sky only when the visitor heads for `/sky` ([D-138](../decisions.md)), at most 120 KB, in three files: Tonight (what is up; also for the plain page and the terminal), the stars, and the screen.

## Folder structure

```
space-portfolio/
├── docs/                  source of truth (this folder)
├── .specify/              Spec Kit: constitution, templates
├── specs/                 Spec Kit: NNN-feature/{spec,plan,tasks}.md
├── app/                   Next.js routes (plain pages) + root layout
├── content/               typed content + zod schemas + site settings
├── tokens/                palette.json, motion.json, layout.json; generated/
├── scripts/               tokens, content check, export finalize, size check, local server
├── src/
│   ├── universe/          canvas, scenes, objects, shaders, camera rigs
│   ├── ui/                DOM pieces shared by plain view and the universe (patch, buttons, cards)
│   ├── plain/             plain view only: header, footer, home sections, motion switch
│   ├── lib/               page metadata, JSON-LD, dates
│   ├── terminal/          parser, file system, console UI, its font; loaded on demand, never imports universe/
│   ├── cursor/            ship cursor: plain DOM and SVG, fetched after the first paint, never imports universe/
│   ├── sky/               what is up tonight: formulas, places, star data, words; pure, never imports universe/
│   ├── audio/             the sounds and what plays them (Web Audio); loaded on demand, no React, no three.js
│   └── state/             zustand store, state machine
├── public/                patch images
└── tests/                 unit, component, e2e
```

Fixed in the feature 01 plan. `app/`, `content/`, `tokens/`, `scripts/`, `src/ui/`, `src/plain/` and `src/lib/` arrive with feature 01; each other folder arrives with the feature that needs it.

## Persistence

`localStorage` only, prefixed `sp:` — `sp:view`, `sp:motion`, `sp:muted`, `sp:cursor`, `sp:camera`, `sp:last`, `sp:found404`, `sp:hints`, `sp:keys` (the line of keys is closed, [D-174](../decisions.md)), `sp:pause` ([D-178](../decisions.md)), `sp:now` (the slugs of the now items seen on this device, [D-124](../decisions.md): reading `/now` as card, page or terminal text adds them; reading the project, or seeing the message, removes them). No cookies; no backend.

## Failure handling

- One frame driver: the canvas runs with `frameloop="never"`, and our `requestAnimationFrame` loop calls `advance()` inside a `try/catch`, so errors thrown in a frame are caught too ([D-062](../decisions.md)).
- Error boundary around the universe: any crash → plain view with a short notice and "try again" (feature 02).
- WebGL context lost → same.
- Content validation errors fail the build (never at runtime).

## Static export constraints

No server runtime: no middleware, no ISR, no API routes, no on-demand image optimisation (images are pre-sized or unoptimised). The 404 page is `404.html`: an ordinary route, `app/lost/`, that the build saves under that name, because links from Next.js's own 404 page reload the document ([D-156](../decisions.md)). Trailing-slash and `/dev/null` paths are verified in feature 01.
