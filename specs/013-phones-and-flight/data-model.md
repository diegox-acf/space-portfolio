# Data model: Phones and flight

Phase 1 of [plan.md](./plan.md). Reasons are in [research.md](./research.md).

## Menu (`src/universe/menu/`)

`open: boolean`, kept by the screen that shows it; never stored. What it holds: [contracts/menu.md](./contracts/menu.md).

Closes by itself when the journey's phase, the page or the autopilot's target changes, when the terminal or the autopilot's list opens, and when the universe goes.

## Section names (`src/lib/home-sections.ts`)

`about`, `projects`, `experiments`, `experience`, `stack`, `extras`, `now`, `dev-null`, `contact`. Used by the home page, the script in `<head>` and the start decision. A test compares them with the page.

## View (changes to `src/state/mode-store.ts`)

| Action | From | To |
|---|---|---|
| `readHere()` | any status | `universe` `off`, `view` `plain`, `canEnter` `true` unless the device can't; no arrival. Writes nothing and marks nothing for the visit |

`decideStart` gets `section: boolean`. With it, `start` becomes `offer`.

## Controls (changes to `src/universe/system/runtime.ts`)

| Field | Type | Meaning |
|---|---|---|
| `controls.knob` | `{ x, y } \| null` | Where the knob is, each −1 to 1, y down; `null` when nobody holds it or it is in the dead zone |
| `controls.push` | `boolean` | The Boost button is held: Boost, and thrust when nothing else gives any |
| `controls.keys`, `controls.steer` | as before | `steer` is never set where the main pointer is a finger |

`controls.boost` is replaced by `push`. Landing, a pause, the menu and a lost pointer clear all of them.

## Flight input (change to `src/universe/logic/flight.ts`)

`most: number`, 0 to 1, default 1: the share of the top speed the ship may reach. Only the knob sets it.

## Fall (changes to `src/state/journey-store.ts`)

| Field or action | Meaning |
|---|---|
| `breaking: boolean` | The ship is on its way out. Never together with `falling` |
| `breakFree()` | Only while `falling`: `falling` `false`, `breaking` `true` |
| `broke()` | Only while `breaking`: `breaking` `false`, and the visitor has the ship |

Everything that ends `falling` today (a target for the autopilot, a landing, another area, parking for good) ends `breaking` too.

## Way through (change to `src/universe/logic/heliopause.ts`)

`Way.turned: boolean`: the edge has turned the ship back, and nobody has steered since.

## Still (`src/state/still.ts`, universe only)

| | |
|---|---|
| Key | `sp:pause`, value `yes`; no key means off |
| Blocked storage | Lasts for the visit |
| On the page | `data-still` on `<html>` while the universe is mounted |
| Read by | every frame (`still()`), the menu's switch |

`flow` = the frame's seconds, or 0 while still. Each stage adds them up to its own ambient time, which therefore never jumps.

## Line of keys (`src/state/keys-line.ts`, flight only)

Key `sp:keys`, value `closed`; no key means open. Blocked storage: for the visit.

## Engine port (`src/state/engine-port.ts`, flight and sound only)

`engineRuns(speed, boosting)`: speed as a share of the top speed with Boost, 0 to 1, once a frame in flight. Costs a function call while nobody listens.

## Handover (change to `src/state/pointer-store.ts`)

`above?: number`: the height, in px from the top, above which the rocket may be seen in the beginning. Only a tapped button sets it.

## Tokens

| File | Name | Value |
|---|---|---|
| `layout.json` | `stick.ring`, `knob`, `side` | 124, 56, 18 px |
| | `thumb.size`, `side`, `bottom`, `gap` | 76, 16, 18, 12 px |
| | `width.menu` | 300 px |
| `motion.json` | `knob.reach`, `dead` | 42 px, 0.14 |
| | `trap.out`: `accel`, `top`, `floor`, `turn`, `past` | 60, 24, 0.3, 9, 2 |
| | `planet404.aim` | 0.358 rad (was 0.1) |
| | `planet404.again` | 0.1 rad: the aim after being turned back |
| | `planet404.keep` | 0.524 rad (was 0.3) |
| | `planet404.lean`: `ease`, `most` | 1.6 a second, 0.5 rad a second |

The engine's numbers stay with the other sounds' in `src/audio/`, where each sound has its own.
