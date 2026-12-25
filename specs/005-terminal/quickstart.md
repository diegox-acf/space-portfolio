# Quickstart: Checking Feature 05

How to prove the terminal works. Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

## Setup

As feature 04: Node 26, pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm build && pnpm start      # http://localhost:4173
```

## Automated

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                # terminal at most 60 KB, none of it up front; other limits unchanged
pnpm test:e2e tests/e2e/<file> --workers=1   # one spec at a time while building; CI runs everything
```

New specs, which cover FR-032: `terminal.spec.ts`, `terminal-travel.spec.ts`, `terminal-phone.spec.ts`. These change, because Terminal was a link to the map until now: `hero`, `switching`, `flight-routes`, `navigation`, `arrive`, `a11y`, `security`. New unit and component tests are listed at the end of [shell.md](./contracts/shell.md#tests) and [terminal-dom.md](./contracts/terminal-dom.md#tests).

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Load the home page, a project page and `/system`; read the network list | No terminal script, style or font. After `>_`: one of each, all from the site, and no 3D on a plain page | FR-027, SC-007 |
| 2 | Open it over the hero, the flight, a card and a plain page, with the button and with Ctrl + backtick; close it with `exit`, Esc, the power key, the shortcut and Back | Every pair leaves the address, title, place, card, scroll position and focus as they were | US1, FR-001 to FR-005, O1 to O8, SC-005 |
| 3 | Press the backtick alone in flight, then inside the terminal | It opens without typing one; then it types one | O3 |
| 4 | Press `>_` during the loading screen, the warp, a landing and a take-off | Nothing opens, then or later | O4 |
| 5 | On an open card, open the terminal and press Back twice quickly | It closes, then the ship takes off | O9 |
| 6 | Close it and press Forward; open it and reload | It stays closed both times, and one Back still leaves the page | O10, O11 |
| 7 | Open a shared link and press `>_` while the 3D loads | The page stays plain, with "Enter the universe" on offer | O5 |
| 8 | First opening: let the boot log play; reload, open it and type `ls` at once | At most 4 s; the log finishes and `ls` is typed whole | FR-006, SC-001 |
| 9 | `ls`, `cd projects`, `ls`, `cat project-1`, `cat ../about`, `cat now` | Titles and where they live; each text from its first line, MORE until the end, the same content as the page | US1, FR-010 to FR-014 |
| 10 | `cat` for every place, compared with its plain page | The same content | FR-013, FR-026, SC-002 |
| 11 | `open` one place of each kind from the hero, the flight and a card | Hero: crossfade, no warp. Then fly, land, card within 7 s. Back and address as for an autopilot pick | US2, FR-015, FR-016, O13 to O16, SC-004 |
| 12 | `open /dev/null` in flight, then Back | Its plain page with the poster swap; the flight again | FR-018, O17 |
| 13 | `open project-1` on a plain page, and on the home page scrolled past the hero (opened with the shortcut) | The page within 2 s, focus on its heading, no 3D, the view choice unchanged | O18, FR-017 |
| 14 | Phone: tap `>_`, `projects/`, `project-1`, `open project-1` | Four taps, no keyboard, the card open | US3, FR-021, SC-003 |
| 15 | Phone: tap the command line, with the visible height shrunk as a keyboard does; turn the phone | Command line and chips right above it, reading place kept; on its side three lines, and Off next to the command line | FR-009, SC-006 |
| 16 | 320 px wide: `ls`, `cat`, `plot`, `patch` | Nothing scrolls sideways but the chips | FR-014 |
| 17 | Each fun command from FR-012 | As in [shell.md](./contracts/shell.md#commands); the disk stops after 6 s, or at a key | US4 |
| 18 | Tab after `cat p`, twice after `open e`; Tab and Shift+Tab on an empty line | Completes; lists; moves the focus | FR-020 |
| 19 | Type HTML, 300 characters, curly quotes, capitals | Printed as text; cut at 200; both quotes work; capitals ignored | FR-029, edge cases |
| 20 | Reduced motion on: open, boot, `plot`, `rm -rf /`, close; switch it on while open | Fades of at most 250 ms; everything at once; the disk still | FR-022, SC-009 |
| 21 | axe with the terminal open, both layouts, 200 % and 400 % zoom, forced colours | No violations | FR-025, SC-008 |
| 22 | Hold the script back, press `>_`; let it through and press again. Then block only the font | The notice with "Open the map"; it opens. System monospace | FR-030, failure notice |
| 23 | Lose the graphics context while it is open | It stays; the 3D's notice shows after closing | Edge cases |
| 24 | Open and close it ten times in flight, after a first warm-up | Memory, geometries and listeners as after the first | SC-010 |
| 25 | Type for a minute with the network list open | No request | SC-007 |
| 26 | Type three commands and half of a fourth; ↑ three times, ↓ four times | Each comes back, then the half-typed one. ADDRESS lamps show the position, DATA lamps the last letter; switches flick on Enter | FR-007, FR-008, FR-019 |
| 27 | Read the accessibility tree while it opens, runs `cat` and `plot`, and closes | Its name, the labelled command line, each text once and in order, one description for the drawing, nothing about lamps or the turning disk | FR-023, FR-024 |
| 28 | On a long plain page, turn the wheel and drag over the dim part and past the end of the text | The page behind doesn't move, open or closed | FR-003 |
| 29 | Send the autopilot to one place, open the terminal just before it arrives, and `open` another | The ship goes to the second place only | FR-015 |
| 30 | Close it and press the shortcut again at once; type a backtick with AltGr | Open again with one history step; typed, and it stays open | O2, FR-004 |

## By hand, on real devices

| Check | Where |
|---|---|
| **After US3:** the console against the picked study (S2, P2): size, glow, lamps, power-on and power-off (SC-011) | Laptop and phone |
| The phone's own keyboard: closed at first, opens on the command line, nothing hidden behind it, back swipe closes only the terminal | Phone |
| A screen reader opens it, runs `ls` and `cat`, and closes it | Laptop |
| The flight runs as smoothly after closing as before | Laptop and phone |
