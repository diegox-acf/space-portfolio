# Data model: The ship cursor

Phase 1 of [plan.md](./plan.md). Values marked "study" are those of the picked render.

## Pointer look (`src/cursor/look.ts`)

One of `system`, `rocket`, `mark`, `none`. The first rule that applies wins:

| # | When | Look |
|---|---|---|
| 1 | Switched off, forced colours, more contrast, no fine pointer, code not running, or something is loading | `system` |
| 2 | The mouse hasn't moved yet, is outside the window, or the last input was a finger | `system` |
| 3 | Over a text field or a part the browser draws (scrollbar, `<select>`, `<video>`) | `system` |
| 4 | A dialog is open and the browser has no popovers | `system` |
| 5 | The rocket has left with the launch, and neither the mouse has moved nor the ship gone out of sight since (a Back, a failure) | `none` |
| 6 | Over the sky, and the reticle shows (also for a destination's name, label or line) | `none` |
| 7 | Over the sky, not level with the flight bar's buttons, and `ship` is true | `mark` |
| 8 | Anything else | `rocket` |

**Under the nose:** `text`, `browser`, `control`, `sky` (the flight area), `hero` (the hero and the 3D scene behind it) or `page` (anything else, cards and panels too). A `control` docks the rocket. While a warp plays, everything counts as `sky`: it covers the page, but not a terminal opened over it. While the button is held to steer, everything counts as `sky` too.

**With `system`** nothing is drawn, and the browser shows its own pointer, or none where there is no mouse.

**Level with the bar's buttons:** inside the box around the Autopilot button and the tools beside it (study). The wide space between the Observatory button and Autopilot is outside it, so it is sky. The land prompt and the black hole's warning count the same way: the mouse goes through their words, so a visitor can still steer there. The short notes over the sky (the keys' hint, the camera's name, news) stay sky. The box is measured when the window's size or the phase changes, never while the mouse moves.

## Pointer store (`src/state/pointer-store.ts`)

| Field | Written by | Meaning |
|---|---|---|
| `ship` | universe | The ship is in sight |
| `reticle` | universe | The reticle shows where the mouse is; not one kept on a place after a finger's tap while the mouse is elsewhere |
| `warp` | universe | A warp or S2's circle covers the page |
| `hole` | universe | `{ x, y, reach }` in client px, or null; changed in place, so it costs nothing per frame |
| `leave` | pointer | Hands the rocket over: `{ x, y, angle }`, or null when it isn't showing |
| `lead` | hero's Launch, warp | Where the rocket was that the warp is drawing, or null. Launch writes it before the journey starts; the warp clears it when it ends |

`tell` writes and is heard only when something is new; `look` makes the pointer look again after any change of the flight, for a card or prompt under a still mouse.

**`ship` by phase:**

| Phase | In sight |
|---|---|
| hero, parked, landed | no |
| all four warps (out, back, to the black hole, home), so also returning; printing, flying, approaching, trapped | yes |
| landing | until the camera has passed the ship (`landing.shipGone`) |
| taking off | from the moment the ship is back |

**Printing in** (a shared link): the ship counts as in sight, but until the picture is there the mouse is still over the page, so for that second it is the rocket.

**`hole`:** in the hero its place and the reach of the pull: the token `pull.zone` for the current layout times the stage's width, so both start together. Beside `/dev/null` only while its card is open, with a reach of 0.3 of the window's width (study). Null in every other state.

**When the universe stops** (a failure, plain view, leaving): it sets `ship`, `reticle` and `warp` to false and `hole` and `lead` to null, so nothing of the flight stays on a plain page.

## Rocket (`src/cursor/motion.ts`, tokens `cursor`)

| Name | Value | From |
|---|---|---|
| Resting angle | −125° | study |
| Speed, smoothed | 30 % of the way per 1/60 s | study |
| Turn | 20 % of the way per 1/60 s, the short way round | study |
| Points where it flies from | 90 px/s | study: 1.5 px a frame |
| Keeps its angle after stopping | 160 ms | study |
| Flame | speed / 540 px/s, at most 1.6; 25 % per 1/60 s | study |
| Trail | twelve dots, one every 12 px, 32 px behind the nose, from 240 px/s; gone in 480 ms | study |
| Press | shrinks to 0.7, back by 22 % per 1/60 s | study |
| Stamp | 450 ms, four at once | study |
| Pull | nearness `n = 1 − distance / reach`; length `1 + 1.1 n`, width `1 − 0.4 n` | study |
| Docked | resting angle, no flame, no pull | FR-004 |
| Look again | every 100 ms for 700 ms after a change | R5 |

All easing is scaled by the real time of the frame. **Reduced motion:** resting angle, no flame, trail, press, stamp or pull; the ring stands still.

**States:** moving → still → resting; docked from any of them; pulled in place of moving or still while a hole is in reach and the nose is over `sky` or `hero`, so never on top of a card, a panel or the terminal.

## Shapes (`src/cursor/shapes.ts`)

| Part | Path (nose at 0, 0, pointing right) | Colour |
|---|---|---|
| Fins | `M-21-7-33-15-29-6ZM-21 7-33 15-29 6Z` | `red` |
| Body | `M0 0C-5-8-18-9-30-7L-30 7C-18 9-5 8 0 0Z` | `cream` |
| Window | circle at −15, 0, radius 3.6 | `teal` |
| Flame | `M1-5-16 0 1 5Z`, 30 behind the nose | `orange` |
| Ring | radius 12; `ink` 5.4 wide, on it `sun` 2.4 wide, dashes 4 and 3.3 | – |
| Mark | ring of 7.5, ticks to 11, dot; `sun` on `ink` | – |

## Cursor choice (`src/plain/cursor-preference.ts`, key `sp:cursor`)

`off`, or no key for on. Anything else reads as on. Blocked storage keeps the choice for the visit. Turning it on removes the key.

## Ship pose (`src/universe/logic/ship-pose.ts`)

`shipPose(view, heading, width, height)` → `{ x, y, angle, length, span }`: the front of the hull on the screen in px, the direction, the length from there to the back of the hull or the side fins' ends (whichever is farther), and the distance between the side fins' tips.

It projects the hull's rings and the two side fins with the view's camera at rest. The lower fin and the flame don't count; the fins' thickness does. The model itself is built from the same numbers, which live here.

**Rule:** the drawing ends with its nose at `x, y`, its length scale `length / 33` and its width scale `span / 30`.

## Lead (`src/universe/logic/lead.ts`, tokens `lead`)

`p` is the warp's progress, 0 to 1 over its 2,550 ms.

| Part | From → to | Value |
|---|---|---|
| Leaves along its nose | 0 → 0.46 | 130 px straight on, blended into the way to the ship's place |
| Size | 0 → 0.55 → 1 | 1 → 2.7 → the ship's length and span |
| Height | 0.5 → 1 | from 10 % of the screen's height below its place up to it |
| Angle | 0.02 → 0.2 → 0.28 → 0.5 | its own → where it flies (toward its place 0.012 later) → up; never faster than 600° a second, so it turns round without a jump where the way is opposite to its nose |
| Turn to the ship's heading | 0.75 → 1 | around the middle of the body; nothing in the chase views |
| Puffs | until 0.75 | one every 26 ms, gone in 520 ms |
| Stars' centre | whole warp | 0.5 of the width, 0.2 of the height (0.7 and 0.32 without a lead) |
| Flash | 0 → 0.3 of the flash | the drawing lies under it and fades |

**Rules:** place, size and angle are continuous in `p`. While the warp holds, the values of `p = 1` stay and the flame keeps burning; a heading that arrives late is approached in 300 ms, but under the flash it counts at once. A new window size recalculates the end.

**Ends:** under the flash; on a skip (at once at its end, under the flash); on Back or a failure (dropped, and the pointer returns where the mouse is).
