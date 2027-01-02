# Quickstart: Phones and flight

Prerequisites: `pnpm install`, `pnpm build`, `pnpm start` (port 4173). Rules are in [contracts/](./contracts/): ME = menu, LP = landing page, FL = flying, ED = edges, ST = still, EN = engine.

## Automatic

| Command | Proves |
|---|---|
| `pnpm test knob flight` | FL2 to FL4, SC-003: eight directions, three cameras, three strengths, 30 to 120 frames a second |
| `pnpm test trap journey-store` | ED1 to ED9, SC-005: 100 falls with a press at different moments, 100 without |
| `pnpm test heliopause` | ED10 to ED15, SC-006: courses at 0°, 5° … 30°, and 36 directions |
| `pnpm test still clocks tagline-type loop` | ST1 to ST4 |
| `pnpm test home-sections boot-script start-decision mode-store` | LP1 to LP9 |
| `pnpm test lead sound-director sound-engine` | EN1 to EN7 |
| `pnpm test menu keys-line flight-controls land-card sky-hud hero` | ME1 to ME15, FL17 to FL22 |
| `pnpm exec playwright test tests/e2e/menu.spec.ts --workers=1` | Scenarios marked A for the menu and the bars, with axe, at both sizes and at 400 % zoom |
| `pnpm exec playwright test tests/e2e/joystick.spec.ts --workers=1` | The same for the joystick, with two fingers |
| `pnpm exec playwright test tests/e2e/still.spec.ts --workers=1` | SC-007: two pictures of each screen, ten seconds apart |
| `pnpm exec playwright test tests/e2e/sections.spec.ts --workers=1` | The section addresses |
| `pnpm check:size` | The hero's files at most 280 KB; sound at most 10 KB |

Run only what a change touches. The full browser run is GitHub's.

## By hand

| # | Do | Expect | |
|---|---|---|---|
| 1 | Open `/`, `/system` and `/sky` at 360 × 640 and 320 × 568 | One row at the top; nothing overlaps | A |
| 2 | On each screen, press every entry of the menu | [menu.md](./contracts/menu.md); nothing needs more than two presses | A |
| 3 | Open and close it by Esc, ✕, its button and a press beside it, over a planet too | It closes; no planet is picked, the ship doesn't land or take off | A |
| 4 | Open a card, Tab past its end, switch the pause on, Esc twice | Into the menu and back; first the menu closes, then the card | A, hand with Narrator |
| 5 | A phone: knob up, right, down, left; a little and fully; all cameras | The ship goes there, slowly and fast | A, Diego |
| 6 | Knob and Boost, knob and Land with two thumbs | Both work | A, Diego |
| 7 | While holding both: take a call, turn the phone, open the menu | Everything lets go | A for the menu, hand |
| 8 | A first visit on a phone, and on a laptop | The hint; the list | A |
| 9 | Someone new flies from Earth to another planet and lands | Under 60 s (SC-004) | Diego |
| 10 | Scroll the 3D landing page by wheel, finger, space bar | Only the picture | A |
| 11 | Open `/#projects`, `/projects`, `/#nope`, each with both remembered views, and without JavaScript | [landing-page.md](./contracts/landing-page.md) | A |
| 12 | From a card's page press "Projects" in the header | The plain home page at Projects, the focus on its heading | A |
| 13 | Fly into the pull; press Boost early, late, or hold it from before | Out, out, falls | A |
| 14 | Fly at the lamp, roughly; then steer away while the dots fill | Through; the ship obeys | A, Diego |
| 15 | Switch the pause on at each screen, also in the middle of the name | Whole name, whole phrase, nothing moves; launch and land still do | A, hand |
| 16 | Switch it off after a minute | It goes on without a jump | hand |
| 17 | The line of keys: press each key, close it, reload, bring it back | [flying.md](./contracts/flying.md) | A |
| 18 | Sound on, on a phone and on a laptop: slowly, fast, Boost, let go, land, mute, terminal | The rumble follows and goes | Diego |
| 19 | Tap Launch on a phone, in each camera | The rocket comes out of the button and is the ship | Diego |
| 20 | Reduced motion on: 2, 13, 19 | No sliding; no stretch; the crossfade | A, hand |
| 21 | An iPhone: everything near the home bar and the round corners, upright and sideways | Nothing hides, nothing scrolls | Diego |
