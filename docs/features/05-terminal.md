# 05 · Terminal

**Tier:** must · **Depends on:** 04 (cards and destinations) · **Milestone:** M4 Dev toys

> **Built and merged (PR #6).**

## Goal

A working 70s **front-panel console (T4)** that navigates the whole site by commands, tells developer jokes, and doubles as a text-only way through the content.

## User stories

- As a developer, I open the terminal and type `ls`, `cat [slug]` to read and `open [slug]` to travel.
- As a curious visitor, I find fun commands (`plot`, `patch`, `sudo`, `colophon`).
- As a keyboard or screen-reader user, I can read all content as text in the terminal.
- As a phone user, I can use quick-command chips instead of typing everything.

## Behaviour

**Opening and closing**
- `>_` button in the hero, the HUD and the header of every plain page (only the icon on a phone, [D-105](../decisions.md)), or **Ctrl + backtick** everywhere. The backtick alone (`` ` ``) works only in flight, like F, E and C ([D-106](../decisions.md)).
- The console rises from the bottom, the world dims, and the CRT powers on: dot → line → picture. `exit`, Esc, the power key, Ctrl + backtick or the browser's Back reverses it and leaves everything as it was: same address, same place, and an open card comes back ([D-104](../decisions.md)). The page behind doesn't scroll meanwhile ([D-112](../decisions.md)). Forward doesn't open it again ([D-110](../decisions.md)).
- Works in every mode: hero, flight, landed, and plain view (where it opens over the page).

**The console (T4)** — visual spec in [design/components.md](../design/components.md)
- Cream poster-style housing, **amber CRT** screen with a soft glow and scan lines ([D-109](../decisions.md)), **orange front panel** with **ADDRESS** (12) and **DATA** (8) lamps and a row of 12 switches ([D-050](../decisions.md)).
- DATA lamps show the bits of each key pressed; ADDRESS lamps show the history position; switches flick when a command runs.
- On a laptop: 800 px wide, 16 lines of text ([D-101](../decisions.md)).
- Screen font **VT323**, loaded only when the terminal first opens. Terminal and font together: at most 60 KB ([D-111](../decisions.md)).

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
| `echo "…"` | Print the text |
| `echo "…" > /dev/null` | The text is eaten by the black hole (feature 06 effect; never leaves the browser) |
| `date` | Date, and tonight's sky summary once feature 09 exists. `cat sky` prints the same summary, and `open sky` goes there ([D-138](../decisions.md)) |
| `colophon` | How the site is built: the same text as the `/colophon` page (feature 01) |
| `mute` | Turn the sound off, or on again ([D-149](../decisions.md)) |
| `history` | Previous commands |
| `clear` | Clear the screen |
| `reboot` | Replay the boot sequence |
| `exit` | Power off the terminal |
| `sudo …` | "diego is not in the sudoers file. This incident will be reported." |
| `rm -rf /` | A short fake panic, then "nice try" |
| anything else | `?SYNTAX ERROR` (the 70s way) |

- What each command and message prints: `specs/005-terminal/contracts/shell.md`.
- **History** with ↑ / ↓. **Tab completion** of commands and paths; a second Tab lists the matches ([D-108](../decisions.md)).
- Output for content commands is real text from the content layer, wrapped to the screen width. Long text stays at its first line, with "MORE"; Space on an empty line, PageDown, the wheel or a finger moves on ([D-101](../decisions.md)).

**Accessibility**
- The input is a labelled text field; the output is an `aria-live="polite"` log; lamps and switches are decorative (`aria-hidden`).
- Every content destination can be read with `ls` + `cat`: the terminal is a complete text-only route through the site.

## Acceptance criteria

- [x] Opens with the button and Ctrl + backtick (the backtick alone in flight); closes with `exit`, Esc, the power key, Ctrl + backtick and Back; focus, address, an open card and where Back leads are as before.
- [x] Power-on and power-off animations play; reduced motion uses a 250 ms fade.
- [x] All commands in the table work; unknown input prints `?SYNTAX ERROR`.
- [x] `open` powers the console off, then lands with the card open in the universe, and goes to the page in plain view; `cat` prints and stays; `cd` only changes the folder.
- [x] DATA lamps reflect each key's bits; ADDRESS reflects history position.
- [x] VT323 is not downloaded until the terminal opens; the terminal chunk is lazy-loaded.
- [x] Screen readers hear command output; keyboard only is enough for everything.
- [x] Unit tests cover the command parser and the file system.

## Mobile

Only the amber screen, edge to edge and full height (P2, [D-101](../decisions.md)): name plate and Off at the top, the text, the chips, a thin strip with the **DATA** lamps. The phone's keyboard opens only when the command line is tapped ([D-107](../decisions.md)); on its side with the keyboard open, Off moves next to the command line ([D-112](../decisions.md)). Upright it shows at least 15 lines of text, or 5 with the keyboard open ([D-114](../decisions.md)). **Quick-command chips** in one row that slides sideways: `help`, `ls`, `whoami`, `plot`, `exit`, plus context chips (current folder's items).

## Reduced motion

No CRT power-on sweep and no switch flicks, and `plot` stays still; lamps still change (state, not motion).

## Out of scope

The secret command and `ls -a` (11), the void-eating effect itself (06), sound clicks (10).

## Open questions

None. The last ones were answered in `/speckit-clarify` on 2026-12-25 (D-104 to D-108).
