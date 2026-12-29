# Contract: Controls

## The mute button (B1)

| | |
|---|---|
| Look | A round button of 44 px, `sky` with a `cream` edge and a speaker in lines, as in the study: waves when on, a cross when muted |
| Landing page | Top right corner, in an empty place of the hero that only shows with the universe. Last in the Tab order, after the way in to the sky: Launch stays first |
| Flight | In the bar after "plain view", before `···`. On a phone in the second row, which stays the last (D-130) |
| Sky | In the bar after "plain view" |
| Name | "Mute", with `aria-pressed`: true while muted. The name never changes, so the state isn't said twice |
| Announced | "Sound off", "Sound on", also for `M` and `mute` |
| Not shown | Without an audio output in the browser, or after the file failed |

It exists before the first click and then shows what will happen: waves, unless the visitor muted the site. As the very first press it mutes, and nothing is heard.

## Settings and the terminal

- **Settings** (flight, with a mouse): a third switch, "Sound", on while not muted.
- **`mute`** in the terminal turns the sound off, or on again, and prints which. It is in `help`. Over a plain page it changes the choice and says that plain pages are silent. Where the browser has no sound, it says so and changes nothing.

## `M`

| Where the focus is | `M` |
|---|---|
| The flight's area (also during a landing), the sky's area, an open card outside its fields | Mutes or unmutes |
| A text field, the terminal, the landing page, a plain page | Nothing of ours |
| With Ctrl, Alt or Meta, or held down | Nothing of ours |

The card needs it: with a card open, the keyboard can't reach the bar. The flight's and the sky's help texts name the key.

## Unmuting

The press itself creates or resumes the output, then the file is fetched if it isn't there yet. A stamp confirms it.
