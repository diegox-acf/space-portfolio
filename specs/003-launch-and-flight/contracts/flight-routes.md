# Contract: Flight and the Address

How the journey and the address move together ([research R4](../research.md), D-075). The journey store decides the scene; the address follows it. Arriving at `/system` never launches on its own.

## Rules

| # | Situation | Address | What happens | History |
|---|---|---|---|---|
| 1 | **Launch** on the hero (universe ready) | `/` → `/system` | Warp out. At the swap point the Observatory unmounts, the System mounts, `router.push('/system')`, and the layer turns fixed and full screen. After the reveal the plain page is inert | +1 entry; `launchedFromHero = true` |
| 2 | **Continue flight** on the hero | `/` → `/system` | As 1 with the crossfade instead of the warp, then the autopilot flies to `last` | +1 entry; `launchedFromHero = true` |
| 3 | **Observatory button** while flying | `/system` → `/` | `router.back()` when `launchedFromHero`, otherwise `router.push('/')`; then rule 4 | back: −1; push: +1 |
| 4 | The address becomes **`/`** while the System **shows** (Back, rule 3, a link) | `/` | Reverse warp: the System unmounts at the swap point, the Observatory mounts and draws, reveal. Inert is removed first; focus to the hero's `h1` | – |
| 5 | **Land** (E or the button), until feature 04 | `/system` → the destination's path | **Park**: `swapTo(path)` from feature 02 (S3, writes nothing). The layer hides, the System pauses, nothing unmounts | +1 entry |
| 6 | **Terminal** in the HUD, until feature 05 | stays `/system` | **Park** and S3 to the plain map at the same address; `sp:view` unchanged | – |
| 7 | The address becomes **`/system`** while **parked** (Back from rule 5) | `/system` | Unpark: the layer shows, the flight resumes where it was | – |
| 8 | The address becomes **`/`** while **parked** | `/` | The scenes swap while the layer is hidden (no warp), then the hero shows | – |
| 9 | **`/system` while the Observatory is the scene**: a first load, Forward after a return, the hero's Terminal stand-in (D-056), a plain link | `/system` | The plain map page, as feature 02 (D-075). A first load offers "Enter the universe", which opens the hero | – |
| 10 | Any other address while the System shows (a link in the HUD's plain view, a typed URL in the same tab) | other | Park, as rule 5 | – |
| 11 | **plain view** in the HUD | stays | Feature 02's `switchToPlain()`: the universe stops, the plain page for the same address, `sp:view=plain` | – |
| 12 | **A failure** while warping or flying | stays | Feature 02's failure path: plain page for the current address, notice, "try again". The journey resets to `hero`; "try again" starts the universe on `/` as feature 02 does | – |

## During a warp

- **A second Launch, a skip, or the Observatory button** during a warp out: the warp ends (skip), then the button's action runs.
- **Back during a warp out,** before the push: the warp finishes, the push is skipped, and the reverse warp plays at once, so the visitor ends on the hero.
- **The address is pushed only at the swap point,** so the plain map page never renders over a visible Observatory.

## Scroll and focus

- Rule 1 pushes with `scroll: false` and scrolls to the top under the warp's cover; the layer is fixed, so nothing visible jumps.
- After rules 4 and 8, the hero is at the top and focus is on its `h1` (feature 02's switch rule).
- After rule 7, focus returns to the flight area.

## Tests

`tests/e2e/flight-routes.spec.ts` covers rules 1, 3 (both branches), 4 (Back), 5, 7, 8 and 9, and the "Back during a warp" rule, at laptop and phone size.
