# Contract: The Journey and the Address

Replaces [feature 03's flight-routes.md](../../003-launch-and-flight/contracts/flight-routes.md). Rules marked **003** are unchanged and listed so this file is complete. Reasons: [research R8 and R9](../research.md), D-081, D-089 to D-093.

**Two principles.** When the journey settles, the address follows, one change at a time. When Back or Forward moves the address, the journey follows. A link followed on a plain page never starts the 3D.

"Destination" below means any landable address. Since feature 006 that includes `/dev/null`; its trip is in [trip.md](../../006-dev-null/contracts/trip.md).

## In the universe

| # | Situation | What happens | History |
|---|---|---|---|
| 1 | **Launch** on the hero (003) | Warp; `/system` pushed at the swap point | +1 |
| 2 | **Continue flight** on the hero | Crossfade to `/system`, then the autopilot flies to the last destination **and lands** | +1, then rule 3 |
| 3 | **A landing settles** (card open) at A | `push(A)`, no scrolling; the title becomes the page's | +1 |
| 4 | **Take-off settles** at A, opened from free flight | `back()` to the `/system` behind it | −1 |
| 5 | **Take-off settles** at A, reached any other way (shared link, Next mission, Back or Forward) | `replace('/system')` | 0 |
| 6 | **A landing called off** (Esc or Take off during the swoop) | Nothing when the address is still `/system`; else rule 4 or 5 (for example on the way to the next mission) | 0 or as 4–5 |
| 7 | **Next mission** at A | Take off, fly, land at B; the address goes straight from A to B | +1 (rule 3) |
| 8 | **Back or Forward to a destination** while the System shows | From a card: take off, short autopilot flight, land. In flight: fly there and land | – |
| 9 | **Back or Forward to `/system`** while landed | Take off | – |
| 10 | **`/`** while the System shows (003) | A card closes first, then the reverse warp | – |
| 11 | **Several quick Back or Forward presses** | Only the last one counts: the current motion ends and the ship goes to the last address | – |
| 12 | **The visitor steers** during a flight started by rule 7 or 8 | The ship is theirs (D-077); the address settles by rule 4 or 5 | as 4–5 |
| 13 | **Observatory button** (003) | `back()` when the entry behind `/system` is the hero, else `push('/')`. From a card, the card closes first. On the way to the next mission, that flight ends and the address settles first | −1 or +1 |
| 14 | **Terminal** (003, until feature 05; since then [overlay.md](../../005-terminal/contracts/overlay.md)) | From a card, take off first; then park, and S3 to the plain map at `/system` | – |
| 15 | *Gone since feature 006 ([trip.md](../../006-dev-null/contracts/trip.md)).* **`/dev/null`** picked in the autopilot | Park, S3 to its plain page; `sp:view` unchanged. On the way to the next mission, that flight ends and the address settles first, as in rule 13 | +1 |
| 16 | **Any other link inside a card** to a page of this site | Park, S3 to that page (the HUD and the card slide off with the scene) | +1 |
| 17 | **Plain view** in the HUD or on a card | S3 to the page at the same address; `sp:view=plain` | 0 |
| 18 | **Back to `/system` or to the card's own address while parked** | Unpark: the flight or the open card is back where it was | – |
| 19 | **Back to `/` while parked** (003) | The scenes swap while hidden; the hero shows | – |

## Opening an address

"May start" means [feature 02's rules](../../002-loading-and-hero/spec.md) for the home page: WebGL2, no remembered plain view, no data saver or slow connection unless the universe was chosen before.

| # | Address opened directly | May start | May not start |
|---|---|---|---|
| 20 | `/` (002) | Loading screen, then the hero | Plain home page |
| 21 | A destination | Its page at once; then S4, already in orbit, card open | Its page; nothing 3D is downloaded |
| 22 | `/system` | The map page; then S4 into free flight beside Earth | The map page |
| 23 | `/projects`, `/experiments`, `/extras` (001) | Forward to that section of the home page | The same |
| 24 | `/colophon` (and `/dev/null` until feature 006). Unknown addresses: [feature 011's not-found.md](../../011-easter-egg/contracts/not-found.md) | Always the plain page | The same |

**The page wins** in rules 21 and 22, and offers "Enter the universe", when before S4 starts:
- the visitor scrolled, tapped, clicked or pressed a key, or the browser restored a scrolled position;
- or 8 seconds have passed since the universe began to load.

A failure while loading shows the page with the notice and "try again", which tries this same address again.

## "Enter the universe"

| # | On | Leads to |
|---|---|---|
| 25 | A destination's page | That destination: the page stays while loading, the button counts up, then S4 with the card open. `sp:view=universe` is written only when S4 starts, so stopping it changes nothing |
| 26 | `/system` | Free flight beside Earth, the same way. A paused flight resumes where it was |
| 27 | Any other page (002) | The hero |

It is on offer whenever the device can run the universe and the flight isn't showing. That includes destination pages opened by a link from the hero's plain sections (D-092), where the universe is already loaded and S4 plays at once.

## Links on plain pages

28. A link from the home page's plain sections or any plain page opens the plain page. Back returns to the same scroll position. Reloading that page counts as opening its address directly (rule 21).
29. **Forward from the hero** to `/system` or a destination: the plain page, as in feature 03, with "Enter the universe" on offer. Arriving by history never launches from the hero.

## Scroll, focus and title

- The page under the flight never scrolls. Unparking and take-off return focus as in [landing-dom.md](./landing-dom.md#focus).
- The title always belongs to the address, because the real page renders under the flight.

## Tests

`tests/e2e/flight-routes.spec.ts` covers rules 3–19 and 28–29. `tests/e2e/arrive.spec.ts` covers 20–27 and "the page wins", each at laptop and phone size. `tests/unit/address.test.ts` covers rules 3–7 and 12 as a table.
