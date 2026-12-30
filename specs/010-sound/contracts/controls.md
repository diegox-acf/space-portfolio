# Contract: Controls

## The mute button (B1)

| | |
|---|---|
| Look | A round button of 44 px, `sky` with a `cream` edge and a speaker in lines, as in the study: waves when on, a cross when muted |
| Landing page | Top right corner, in an empty place of the hero that only shows with the universe. Last in the Tab order, after the way in to the sky: Launch stays first |
| Flight | In the bar after "plain view", before `···`. On a phone in the second row, which stays the last (D-130). With a mouse at 400 % zoom the bar has `···` too, so its terminal button is `>_` alone there, as in the plain header (D-105) |
| Sky | In the bar after "plain view", in one row: at 400 % zoom and on the smallest phones its terminal button is `>_` alone too |
| Name | "Mute", with `aria-pressed`: true while muted. The name never changes, so the state isn't said twice |
| Announced | "Sound off", "Sound on", only for `M`: the button says its own state, and the terminal reads out what `mute` prints |
| Focus | A press with the mouse in flight or in the sky leaves the focus where it was, so the keys go on working. If the button goes away while it has the focus (no sound after all), the focus moves to the flight's or the sky's area, or to Launch; from the switch in Settings to the panel's first one |
| Not shown | Without an audio output in the browser, or after the file failed. A warp and the trap's closed picture cover it with the rest of the bar, for a few seconds. At 400 % zoom the open autopilot list covers the bar, as it did before this feature: closing it brings the button back, as with a card (D-150) |

It exists before the first click and then shows what will happen: waves, unless the visitor muted the site. As the very first press it mutes, and nothing is heard.

## Settings and the terminal

- **Settings** (flight, with a mouse): a third switch, "Sound", on while not muted.
- **`mute`** in the terminal turns the sound off, or on again, and prints which: `Sound off.`, `Sound on.` It is in `help`, and Tab completes it. Over a plain page it changes the choice and adds `Pages like this one are always silent.` Where there is no sound, it says `mute: there is no sound here` and changes nothing.

## `M`

| Where the focus is | `M` |
|---|---|
| The flight's area (also during a landing), the sky's area, an open card outside its fields | Mutes or unmutes |
| A text field, the terminal, the landing page, a plain page | Nothing of ours |
| With Ctrl, Alt or Meta, or held down | Nothing of ours |

The card needs it: with a card open, the keyboard can't reach the bar, and in a very small window the card covers it (D-150). The flight's and the sky's help texts name the key, and the card has it as `aria-keyshortcuts`.

## Unmuting

The press itself creates or resumes the output, also when it is `M` or Enter after `mute` (D-150), then the file is fetched if it isn't there yet. A stamp confirms it. Unmuted from another tab, a page without an output waits for its next click.
