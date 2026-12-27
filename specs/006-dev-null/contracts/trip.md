# Contract: The trip, the address and the prompts

Amends feature 004's [routes.md](../../004-landing-and-cards/contracts/routes.md) and feature 005's [overlay.md](../../005-terminal/contracts/overlay.md). Everything not listed here stays as there.

## Destinations

- `/dev/null` is a destination like the others, everywhere a list of them is used: the autopilot, Continue flight, shared links, "Enter the universe", the terminal, Back and Forward.
- **Rule 15 is gone** (it opened the plain page). **Rule 24** no longer names `/dev/null`. **O17** is now O13 to O16 for `/dev/null` too.

## Trip rules

| # | When | Then | History |
|---|---|---|---|
| V1 | A place in the other area is picked, in flight | The ship turns toward the way out (0.9 s), the warp plays, the ship flies on, lands, the card opens | As rules 3 and 4: one step when the card opens |
| V2 | A place in the other area is picked on an open card (`open`, Next, Forward) | Take-off, then V1 | As rule 12 |
| V3 | Click, tap, Space or Esc while the warp's streaks play | They end at once | 0 |
| V4 | E, or the round button, while an edge offers the warp | The warp, then free flight: beside the hole, or beside Earth at the usual start | 0 |
| V5 | The Observatory button or Back to `/` during the warp or S2 | They end; the return to the hero plays | As rule 13 |
| V6 | Back or Forward to a place during the warp or S2 | The ship goes there afterwards, by V1 if needed | 0 |
| V7 | Back to `/system` during the warp | The target is dropped; free flight where the warp leads | 0 |
| V8 | Another page of the site during the warp or S2 | Parked once they have ended (rule 16) | 0 |
| V9 | Continue flight to `/dev/null` | The crossfade leads straight to the hole's area; the ship flies and lands | As feature 003 |
| V10 | A shared link to `/dev/null`, or "Enter the universe" on its page | Rules 20 to 23: the scene prints in, landed, card open | 0 |
| V11 | Reload or a direct visit at `/system` | Beside Earth, always | 0 |
| V12 | `/dev/null` picked while in its area | Flies and lands, no warp. Already landed: nothing | As rule 3 |
| V13 | Reduced motion | No turn, no streaks: one crossfade of 250 ms | |

## Prompts

One prompt at a time. A destination in range comes first.

| Where | Name | Button (E) | Phone |
|---|---|---|---|
| Within 36 of the hole, not falling | `/dev/null` | Land (E) | Land |
| `system`, farther than 92 from the sun and within 0.6 rad of the hole | The black hole | Warp (E) | Warp |
| `void`, farther than 62 from the hole | The solar system | Warp home (E) | Warp |

Markup: the land prompt's own (`.land-prompt`, `data-offer="far"` or `"home"` instead of `data-dest`).

While the ship turns before the warp (V1) the places have no names: seen low over the plane they would pile up on the sun.

## Attributes

- `.universe-layer` and `.flight-hud`: `data-area="system"` or `"void"`; `data-journey` can be `trapped`.
- `.flight-hud`: `data-falling` while the hole pulls the ship.

## Announcements (each once, polite)

| When | Text |
|---|---|
| The warp starts | "Warping to the black hole." / "Warping home." |
| It ends without a target | "Beside the black hole." / "Back beside Earth." |
| An offer appears | "Press E to warp to the black hole." / "Press E to warp home." (phone: "Tap Warp to …") |
| Landed, take-off | As every destination |

## Tests

Unit: area of a place, every step of the store, `settle()` with `/dev/null`, offers. Browser: `void-trip.spec.ts`: quickstart 1 to 10.
