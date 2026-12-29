# Data model: Sound

## Sound choice

| Field | Values | Rules |
|---|---|---|
| `SoundChoice.muted` | `true`, `false` | Stored as `sp:muted` = `yes`; no key, or anything else, means not muted. Blocked storage: it holds for the visit |

A change on the page, or in another tab of the site, reaches the button, the switch and the gate.

## Gate

| Field | Values | Rules |
|---|---|---|
| `Gate.file` | `none`, `loading`, `ready`, `failed` | Leaves `none` only while the universe shows and the site isn't muted. `failed` hides the button for the visit |
| `Gate.output` | none, or the audio output | Created only inside a click on something pressable, never while muted, once per visit |
| `Gate.audible` | `true`, `false` | True while the site isn't muted, the tab is visible and the universe has the screen; on the landing page also only while the mute button is in view (or the terminal is over it). False: fade, then suspend |

If the browser has no audio output at all, `file` starts as `failed`.

## Moment

What the site tells the director. The full table, with triggers and ends, is [contracts/moments.md](./contracts/moments.md).

| Field | Rules |
|---|---|
| `Moment.name` | One of `press`, `launch`, `trip`, `turn`, `land`, `cardOpen`, `cardClose`, `key`, `switch`, `hum`, `zip`, `asteroid`, `trap`, `collected` |
| `Moment.kind` | `short` ends by itself; `movement` has one voice for all, and a new one or an early end fades the last; `held` (`hum`, `trap`) lasts until it is told to end |
| `Moment.gap` | Shortest time between two of the same: `key` 45 ms, `press` 60 ms, others none |

Moments while `Gate.audible` is false are dropped, never played later. A `held` one that is still going on when the sound comes back starts again.

## Background

| Field | Values | Rules |
|---|---|---|
| `Background.level` | full, back, off | Off while not audible. Back (a fifth) during `launch`, `trip` and `trap`; full again within a second after them |

## Round of the letters

| Field | Values | Rules |
|---|---|---|
| `Round.state` | `waiting`, `sounding`, `done` | `waiting` on arriving at the hero. The ✦, always the first letter to go, starts it, if audible. The asteroid's crack ends it. Leaving the hero and coming back waits again; opening the terminal or scrolling doesn't |
