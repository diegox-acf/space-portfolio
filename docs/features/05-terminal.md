# 05 · Terminal

**Tier:** must · **Depends on:** 04 (cards and destinations) · **Milestone:** M4 Dev toys

## Goal

A working 70s **front-panel console (T4)** that navigates the whole site by commands, tells developer jokes, and doubles as a text-only way through the content.

## User stories

- As a developer, I open the terminal and type `ls`, `cat [slug]` to read and `open [slug]` to travel.
- As a curious visitor, I find fun commands (`plot`, `patch`, `sudo`, `colophon`).
- As a keyboard or screen-reader user, I can read all content as text in the terminal.
- As a phone user, I can use quick-command chips instead of typing everything.

## Behaviour

**Opening and closing**
- `>_` button in the hero and HUD, or the backtick key (`` ` ``) when focus is not in a text field.
- The console rises from the bottom, the world dims, and the CRT powers on: dot → line → picture. `exit`, Esc or the power key reverses it.
- Works in every mode: hero, flight, landed, and plain view (where it opens over the page).

**The console (T4)** — visual spec in [design/components.md](../design/components.md)
- Cream poster-style housing, **amber CRT** screen, **orange front panel** with **ADDRESS** (12) and **DATA** (8) lamps and a row of 12 switches ([D-050](../decisions.md)).
- DATA lamps show the bits of each key pressed; ADDRESS lamps show the history position; switches flick when a command runs.
- On a laptop: 800 px wide, 16 lines of text ([D-101](../decisions.md)).
- Screen font **VT323**, loaded only when the terminal first opens.

**Boot sequence (first open per visit)**
- A short boot log (memory check, "LOADING UNIVERSE…", the `patch` drawing), skippable with any key. Later opens skip straight to the prompt.

**Virtual file system** — mirrors the routes, built from content

```
/
├── about
├── stack
├── experience
├── contact
├── projects/     (6)
├── experiments/  (4)
├── extras/       (4)
├── now
└── dev/
    └── null
```

**Commands**

| Command | Result |
|---|---|
| `help` | List commands |
| `ls [path]` | List a folder (`ls -a` is part of feature 11) |
| `cd <path>` | Change folder; the ship and the page stay where they are ([D-103](../decisions.md)) |
| `cat <name>` | Show the content as text and stay in the terminal ([D-100](../decisions.md)) |
| `open <name>` | Power off, fly there, land and open the card; from the hero, crossfade into the system first; over a plain page, go to that page ([D-100](../decisions.md)) |
| `whoami` | Short profile: full name, nickname, tagline |
| `plot` | Draw the black hole as shaded ASCII art; its disk turns for six seconds ([D-102](../decisions.md)) |
| `patch` | Draw DIEGO✦ in big ASCII letters, with the year ([D-102](../decisions.md)) |
| `echo "…" > /dev/null` | The text is eaten by the black hole (feature 06 effect; never leaves the browser) |
| `date` | Date, and tonight's sky summary once feature 09 exists |
| `colophon` | How the site is built: the same text as the `/colophon` page (feature 01) |
| `history` | Previous commands |
| `clear` | Clear the screen |
| `reboot` | Replay the boot sequence |
| `exit` | Power off the terminal |
| `sudo …` | "diego is not in the sudoers file. This incident will be reported." |
| `rm -rf /` | A short fake panic, then "nice try" |
| anything else | `?SYNTAX ERROR` (the 70s way) |

- **History** with ↑ / ↓. **Tab completion** of commands and paths (should).
- Output for content commands is real text from the content layer, wrapped to the screen width. Long text stays at its first line, with "MORE"; Space on an empty line, PageDown, the wheel or a finger moves on ([D-101](../decisions.md)).

**Accessibility**
- The input is a labelled text field; the output is an `aria-live="polite"` log; lamps and switches are decorative (`aria-hidden`).
- Every content destination can be read with `ls` + `cat`: the terminal is a complete text-only route through the site.

## Acceptance criteria

- [ ] Opens with the button and the backtick key; closes with `exit`, Esc and the power key; focus returns to where it was.
- [ ] Power-on and power-off animations play; reduced motion uses a 250 ms fade.
- [ ] All commands in the table work; unknown input prints `?SYNTAX ERROR`.
- [ ] `open` powers the console off, then lands with the card open in the universe, and goes to the page in plain view; `cat` prints and stays; `cd` only changes the folder.
- [ ] DATA lamps reflect each key's bits; ADDRESS reflects history position.
- [ ] VT323 is not downloaded until the terminal opens; the terminal chunk is lazy-loaded.
- [ ] Screen readers hear command output; keyboard only is enough for everything.
- [ ] Unit tests cover the command parser and the file system.

## Mobile

Only the amber screen, edge to edge and full height (P2, [D-101](../decisions.md)): name plate and Off at the top, the text, the chips, a thin strip with the **DATA** lamps, then the phone's keyboard. **Quick-command chips** in one row that slides sideways: `help`, `ls`, `whoami`, `plot`, `exit`, plus context chips (current folder's items).

## Reduced motion

No CRT power-on sweep and no switch flicks, and `plot` stays still; lamps still change (state, not motion).

## Out of scope

The secret command and `ls -a` (11), the void-eating effect itself (06), sound clicks (10).

## Open questions

| Question | Default |
|---|---|
| Tab completion in v1? | Should (cut if short on time) |
