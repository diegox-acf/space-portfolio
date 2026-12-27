# Contract: The terminal

Amends feature 005's [shell.md](../../005-terminal/contracts/shell.md).

## `echo "…" > /dev/null`

1. The command and `› the void accepts your offering.` print.
2. A black hole in characters appears, 61 × 13, or 39 × 11 where fewer than 61 fit. Never higher than the screen: above a phone's keyboard it is a small one, down to 3 rows, and it is in view as long as it lasts. The text stands on its top row, as many signs as fit. Its letters leave one after the other, circle the hole and fall in.
3. After at most 5 s the drawing folds up and is gone. `[ok] 0 bytes kept` prints.

- **Without a text** (`echo > /dev/null`): the messages only.
- **A key, a tap, another command, closing, a hidden tab:** the drawing goes at once and the last line is there. What was typed is not lost.
- **Reduced motion:** the drawing stands still with the text on its top row for 1 s, then goes.
- **Assistive technology:** the drawing is `aria-hidden`; the two lines are read, each once.
- **Signs of other fonts** (emoji, East Asian, Hebrew, Arabic) each have a box of whole characters, so the hole keeps its shape.
- **Scrolled away meanwhile:** the place being read stays when it ends.
- `history` keeps the command as typed, in memory only, as before.

## `open /dev/null`, `cat /dev/null`

- In the universe: `› AUTOPILOT ENGAGED`, and the trip (V1, V2, V9). On a plain page: its page, as before.
- `cat` offers "flies there and lands" in the universe.

## Tests

Unit: the drawing at every width (never wider than the screen), all letters gone at the end, the command's lines and effect. Component: ending it by key, tap and command; reduced motion. Browser: in `terminal.spec.ts` and `terminal-travel.spec.ts`.
