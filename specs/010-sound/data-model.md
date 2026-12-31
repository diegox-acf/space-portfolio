# Data model: Sound

## Sound choice

| Field | Values | Rules |
|---|---|---|
| `SoundChoice.muted` | `true`, `false` | Stored as `sp:muted` = `yes`; no key, or anything else, means not muted. Blocked storage: it holds for the visit |
| `SoundChoice.available` | `true`, `false` | False where the browser has no audio output, or once the file has failed. Then the button isn't shown, and `mute` says so |

A change on the page, or in another tab of the site, reaches the button, the switch and the gate.

## Gate

| Field | Values | Rules |
|---|---|---|
| `Gate.file` | `none`, `loading`, `ready`, `failed` | Leaves `none` only while the universe shows and the site isn't muted: when the browser is idle, after 2 s at the latest, or with a press that comes first. `failed` hides the button for the visit |
| `Gate.output` | none, or the audio output | Created only inside a click on something pressable, or the key press that turns the sound on (D-150); never while muted, once per visit. If the browser stops it by itself (headphones, a phone call), the next press or return wakes it |
| `Gate.audible` | `true`, `false` | True while the site isn't muted, the tab is visible, the universe has the screen and the journey isn't `parked`. In the phase `hero` also only while the mute button is in view: the terminal over it doesn't count, and below the hero the terminal is as silent as a plain page. Warps, turns and the trap's closed picture cover the button for a moment and don't count either. False: fade (30 ms when muting, 300 ms otherwise, so a link's stamp is still heard), then suspend |

If the browser has no audio output at all, `file` starts as `failed`.

## Moment

What the site tells the director. The full table, with triggers and ends, is [contracts/moments.md](./contracts/moments.md).

| Field | Rules |
|---|---|
| `Moment.name` | One of `press`, `launch`, `trip`, `turn`, `land`, `cardOpen`, `cardClose`, `key`, `switch`, `hum`, `zip`, `asteroid`, `crack`, `trap`, `collected` |
| `Moment.kind` | `short` ends by itself; `movement` has one voice for all, and a new one or an early end fades the last; `held` (`hum`, `trap`) lasts until it is told to end |
| `Moment.gap` | Shortest time between two of the same: `key` 45 ms, `press` 60 ms, others none |

Moments while `Gate.audible` is false are dropped, never played later. A `held` one that is still going on when the sound comes back starts again.

## Background

| Field | Values | Rules |
|---|---|---|
| `Background.level` | full, back, off | Off while not audible. Back (a fifth) during `launch`, `trip` and `trap`; it rises again over about two seconds after them, as in the study |

## Round of the letters

| Field | Values | Rules |
|---|---|---|
| `Round.state` | `waiting`, `sounding`, `done` | `waiting` on arriving at the hero, by a trip, a turn or from another page. The ✦, always the first letter to go, starts it, if audible. The asteroid's crack ends it, heard or not. Nothing of it is heard once the hero is left, though the warp still draws it up to the flash. Leaving the hero and coming back waits again; opening the terminal or scrolling doesn't |
