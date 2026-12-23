# Quickstart: Checking Feature 03

How to prove the feature works. Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

## Setup

As feature 02: Node 26, pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm build && pnpm start      # http://localhost:4173
```

## Automated

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                # hero < 1 MB, whole world < 4 MB, no 3D code in any first load
pnpm test:e2e tests/e2e/<file> --workers=1   # one spec at a time while building; CI runs everything
```

The flight specs use feature 02's universe setup (the GPU-name init script) and also install three's devtools hook to read the ship, the draw calls and the memory from the test side ([research R10](./research.md)). New specs: `launch.spec.ts`, `autopilot.spec.ts`, `flight.spec.ts`, `cameras.spec.ts`, `flight-routes.spec.ts`, `continue.spec.ts`; `failure`, `security` and `a11y` grow.

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | On the hero, press Launch and step the clock through 3 s | The warp covers the scene, the streaks and the bent light play, the address becomes `/system` behind the cover, the flash fades on the ship near the sun; the autopilot is open with the hint (first flight); focus on the flight area | US1, FR-001, FR-005 |
| 2 | Launch again and click (then Space, then Esc, then a tap on the phone) during the warp | The warp ends within 100 ms of fake time; a second skip does nothing more | US1, SC-001 |
| 3 | Throttle the System's files (route delay) and launch | The streaks hold at full length until the System is ready, then the reveal plays | FR-003 |
| 4 | From flight, press the Observatory button; then launch and press Back | Both play the reverse warp (1.4 s) and bring the hero back with the sections below; focus on the hero's `h1`; Back after the button's return doesn't relaunch | US1, FR-004, flight-routes 3–4 |
| 5 | List the labels and the autopilot items | Every destination type is there; projects ordered newest-closest by orbit and sized S/M/L; the menu matches FR-021; no Planet 404 | US1, FR-006, FR-007, FR-021 |
| 6 | Open the autopilot with F (with it already open, F moves focus into it; Esc on the sky closes it); reach each destination by keyboard only | ↑/↓/→/←/Enter/Esc work; each flight 2–3 s on the dotted path; arrival announced; the land prompt names it and stays while the ship keeps pace (D-083) | US2, SC-002, FR-025 |
| 7 | Click a planet in view (laptop); tap one (phone) | The autopilot flies there | US2, D-077 |
| 8 | During an autopilot flight, press W (laptop) or hold the sky (phone) | The autopilot stops and the ship flies from where it is | D-077 |
| 9 | Hold W for 2 s, then A; hold Shift with W | Speed rises to max, the ship turns and banks; boost reaches boost max | US3, FR-013, FR-014 |
| 10 | Phone: hold a finger to the upper right for 2 s; then hold Boost with a second finger | The ship turns toward the point and flies there; Boost speeds it up; lifting coasts | US3, FR-015 |
| 11 | Press C three times; reload; launch | top-down → chase → high chase, each announced; after reload the last view is used; a first visit (cleared storage) starts in high chase | US3, SC-007 |
| 12 | Fly straight out past the edge | The ship slows and turns back toward the sun | US3, FR-016 |
| 13 | Fly into range of a planet, press E (or click the prompt's Land (E) button) | The land prompt shows, then Land opens the planet's plain page with S3 and focus on its heading; `sp:view` unchanged; Back returns to the flight where it was. Nothing is in range at the start (D-083) | FR-027, FR-028, flight-routes 5, 7 |
| 14 | Reach a destination, reload `/`, press Continue flight; then remove it from `sp:last`'s content (stale value) | Continue flight shows, crossfades into the system and flies there; with a stale value it doesn't show and the key is removed | US4, FR-032 |
| 15 | Turn on reduced motion and repeat 1, 6 and 11 | Crossfades and cuts of 250 ms; no banking, exhaust, tumbling or blinking; orbits still creep | FR-033, SC-009 |
| 16 | Ten launches and returns in a row | One scene at a time; `renderer.info.memory` geometries and textures equal the value after the first return | SC-006 |
| 17 | Top-down view at full boost, laptop and phone | `renderer.info.render`: under 100 draw calls and 150k triangles | SC-004, FR-035 |
| 18 | Force a lost context and a crash in flight; abort the System's files before a launch | The plain page for the current address, the notice and "try again"; `sp:view` unchanged | FR-037 |
| 19 | Run axe on the HUD, the open autopilot and the phone controls; Tab through the flight | No violations; the plain page is inert while flying; every control ≥ 44 px on the phone | SC-008, FR-039 |
| 20 | `pnpm check:size` after a build | Hero under 1 MB, whole world under 4 MB (about 290 KB expected), no System chunk in the hero's list | SC-005 |

## By hand, on real devices

| Check | Where |
|---|---|
| The system and the flight match the flight study and the picks (D-073, D-074): the poster look, the warp, the ship, the three cameras, touch steering, Boost and Land | Laptop and phone (SC-010) |
| Flying feels responsive and fun; any destination by hand in about 10 s with boost | Laptop and phone (SC-003, SC-010) |
| Frame rate: 60 fps on the laptop, 30+ fps on the mid-range phone, with the dev stats overlay | Laptop and Android phone (SC-004) |
| A screen reader (NVDA or VoiceOver) can launch, use the autopilot, hear arrivals and return | Laptop |
