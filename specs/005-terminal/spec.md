# Feature Specification: Terminal

**Feature Branch**: `005-terminal`

**Created**: 2026-12-25

**Status**: Approved by Diego, 2026-12-25 (after clarify: D-104 to D-108)

**Input**: User description: "Feature 05: Terminal, from docs/features/05-terminal.md (the source of truth), with D-100 to D-103 (cat reads and open travels; laptop size S2 and phone P2; plot L3 and patch M2; cd only changes the folder), plus D-014, D-050, D-056, D-081, D-089 to D-092 and D-097; design base docs/explorations/space-terminal-console-study.html and space-terminal-study.html. Tests are required."

**Source**: [docs/features/05-terminal.md](../../docs/features/05-terminal.md). If this spec disagrees with `docs/`, the doc is right. The picked look and behaviour are in [space-terminal-console-study.html](../../docs/explorations/space-terminal-console-study.html) (T1, S2, P2, L3, M2) and [space-terminal-study.html](../../docs/explorations/space-terminal-study.html) (T4). The console's parts are in [components.md](../../docs/design/components.md) › Terminal console, its motion in [motion.md](../../docs/design/motion.md).

## Clarifications

### Session 2026-12-25

- Q: While the terminal is open, what should the browser's Back button (or the phone's back swipe) do? → A: It closes the terminal and leaves the visitor exactly where they were, on phones and laptops; the address doesn't change, and closing it any other way leaves no extra step to go back through (D-104).
- Q: How should someone reading a plain page open the terminal: from a button in the page header, from the footer, or not at all? → A: From a `>_` button in the header of every plain page: "`>_` Terminal" on a laptop, only the icon on a phone (D-105).
- Q: Which keyboard shortcut should open the terminal? → A: Ctrl + backtick everywhere, plus the backtick alone while flying, like F, E and C (D-106).
- Q: When the terminal opens on a phone, should the phone's keyboard come up by itself, or only when the visitor taps the command line? → A: Only when they tap the command line; tapping a chip never opens it (D-107).
- Q: Should the Tab key complete commands and names in this first version of the terminal, or come later? → A: In this version: Tab completes commands, folders and names, and a second Tab lists the matches (D-108).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the console and read the site as text (Priority: P1)

From anywhere on the site, a visitor presses the `>_` button or Ctrl + backtick. A 1970s console rises from the bottom, its amber screen switches on, and it waits for a command. With `ls` and `cd` they look around the site as folders, and with `cat` they read any place as text: a project, the work history, the contact links. `exit` or Esc switches it off and leaves them exactly where they were.

**Why this priority**: this is the terminal. It is also a complete text-only way through the site, which helps keyboard and screen-reader users most.

**Independent Test**: on a laptop, open the terminal over the hero, the flight, an open card and a plain page; read every place with `ls` and `cat`; close it, and check that nothing behind it changed.

**Acceptance Scenarios**:

1. **Given** the hero, the flight, an open card or a plain page, **When** the visitor presses `>_`, **Then** the console rises, what is behind it dims, the screen powers on (dot, line, picture), and on a laptop the command line has the focus.
2. **Given** any page or scene, **When** they press Ctrl + backtick, **Then** the same happens; pressing it again closes the terminal. **Given** the flight has the focus, **When** they press the backtick alone, **Then** the terminal opens too, and no backtick is typed into the command line.
3. **Given** the first opening of this visit, **When** the screen comes on, **Then** a short boot log plays, ending with DIEGO✦ in big letters and "TYPE help FOR COMMANDS"; any key skips to the end of it. **When** they open it again later in the visit, **Then** the earlier text is still there and the command line is ready at once.
4. **Given** the command line, **When** they type `ls`, **Then** the current folder's items print, each with its title and where it lives in space; **When** they type `cd projects` and then `ls`, **Then** the prompt shows the folder, the projects are listed, and neither the ship nor the page has moved.
5. **Given** any place, **When** they type `cat` and its name, **Then** its whole content prints as text, wrapped to the screen, starting at its first line.
6. **Given** a text longer than the screen, **When** it has printed, **Then** "MORE" shows; Space on an empty command line, PageDown, the wheel or a finger moves on, and "MORE" goes away at the end.
7. **Given** a mistyped command, **When** they press Enter, **Then** `?SYNTAX ERROR` prints; a name that doesn't exist prints a message that says so and names it.
8. **Given** earlier commands, **When** they press ↑ and ↓, **Then** the commands come back one by one and the ADDRESS lamps show the position; every typed key shows its bits on the DATA lamps, and the switches flick on Enter.
9. **Given** the open terminal, **When** they type `exit`, press Esc, press the power key or press Back, **Then** the screen shrinks to a dot, the console sinks, and the focus returns to where it was.
10. **Given** a screen reader, **When** a command prints, **Then** the text is read out, and lamps, switches and scan lines are never mentioned.

---

### User Story 2 - Travel with a command (Priority: P1)

The visitor types `open project-3`. The console switches itself off, the ship flies to Mars, lands, and the card opens. From the hero it takes them into the solar system first. On a plain page it opens the project's page.

**Why this priority**: it joins the terminal to the universe. Without it the console is a separate toy.

**Independent Test**: from the hero, the flight, an open card and a plain page, `open` one place of each kind and check where the visitor ends up, the address, and what Back does.

**Acceptance Scenarios**:

1. **Given** the flight, **When** the visitor types `open project-3`, **Then** "AUTOPILOT ENGAGED" prints, the console powers off, the ship flies there and lands with the card open, and the address is the project's.
2. **Given** the hero, **When** they type the same, **Then** the scene crossfades into the system without the warp, and the ship flies there and lands, as Continue flight does.
3. **Given** a card open at one place, **When** they open another place, **Then** the ship takes off, flies there and lands. **When** they open the place where they already are, **Then** the console powers off and its card shows.
4. **Given** a plain page, **When** they type `open project-3`, **Then** the console powers off and the project's plain page shows; no 3D starts and the remembered view choice doesn't change.
5. **Given** the universe, **When** they type `open /dev/null`, **Then** its plain page opens with the poster swap, as from the autopilot ([D-090](../../docs/decisions.md)), and Back returns to the flight.
6. **Given** a folder, **When** they type `open projects`, **Then** a message says it is a folder and suggests `ls projects`; nothing moves.
7. **Given** a text just printed by `cat`, **When** it ends, **Then** a last line says that `open` with the same name goes there.
8. **Given** a landing that began in the terminal, **When** they press Back, **Then** the same address rules apply as for a landing from the autopilot.

---

### User Story 3 - Use it on a phone (Priority: P1)

On a phone the amber screen fills the whole display, with the name plate and Off at the top. Below the text, a row of command chips means most visitors never type: tap `projects/`, tap a project, read it, tap `open project-1`, and the ship is on its way.

**Why this priority**: many visitors come by phone, and the console must be as useful there. The layout is the picked P2 ([D-101](../../docs/decisions.md)).

**Independent Test**: on a phone, reach, read and open a project with chips alone, then do the same by typing.

**Acceptance Scenarios**:

1. **Given** a phone, **When** the visitor taps `>_`, **Then** the amber screen covers the display edge to edge, with the name plate and Off at the top, the text, the command line, one row of chips and a thin strip with the DATA lamps. The phone's keyboard stays closed; **When** they tap the command line, **Then** it comes up and everything moves above it.
2. **Given** the top folder, **When** they look at the chips, **Then** they find `help`, `ls`, `whoami`, `plot`, `exit` and the folder's items, and the row slides sideways. **When** they tap `projects/`, **Then** the chips become the projects, `cd ..` and `exit`.
3. **Given** a project's chip, **When** they tap it, **Then** its text prints as with `cat`, and `open` with that name becomes the first chip.
4. **Given** the phone's keyboard opens, closes or changes height, **When** the space changes, **Then** the command line and the chips stay visible right above it and the reading place is kept.
5. **Given** a drawing or a list, **When** it prints at 320 px wide or more, **Then** it fits the width; nothing scrolls sideways except the chips.
6. **Given** the open terminal, **When** the visitor swipes back, **Then** only the terminal closes, and the place behind it is as they left it, with its card open if it was.
7. **Given** the phone is turned, **When** it is in landscape, **Then** the command line, at least three lines of text and Off stay visible with the keyboard open.

---

### User Story 4 - Find the fun commands (Priority: P2)

A curious developer types `plot` and gets the black hole in characters, with its disk turning. `patch` prints DIEGO✦ in big letters. `sudo` gets reported, `rm -rf /` pretends to destroy the universe, and `echo "my bugs" > /dev/null` is accepted by the void. Tab completes names.

**Why this priority**: these jokes make the site memorable to developers, but the terminal is useful without them.

**Independent Test**: type each command and compare it with the table in FR-012, with and without reduced motion.

**Acceptance Scenarios**:

1. **Given** the command line, **When** the visitor types `plot`, **Then** the shaded black hole prints and its disk turns for six seconds, then stays still; typing meanwhile stops it at once.
2. **Given** `patch`, **When** it runs, **Then** DIEGO✦ prints in big letters with the year and "software developer" under it.
3. **Given** `sudo` with anything, **When** it runs, **Then** "diego is not in the sudoers file. This incident will be reported." prints. **Given** `rm -rf /`, **Then** a fake panic of at most 3 seconds ends with "nice try", and nothing on the site changes.
4. **Given** `echo "some text" > /dev/null`, **When** it runs, **Then** `[ok] 0 bytes kept` prints and nothing is sent or stored.
5. **Given** the start of a command or name, **When** they press Tab, **Then** it is completed; with several matches the common part is completed, and a second Tab lists them.
6. **Given** `whoami`, `date`, `colophon`, `history`, `clear` and `reboot`, **When** they run, **Then** each does what FR-012 says.

---

### Edge Cases

**Opening and closing**

- **`>_` or the shortcut during the loading screen, the warp, a landing swoop, a take-off or the return:** nothing opens until that motion ends; the press isn't kept for later.
- **Pressed twice, or while it is closing:** there is only ever one console, and it ends in the state asked for last.
- **A backtick typed in the terminal or another text field:** it is typed, as normal. On a Mac the shortcut is also Ctrl, since Cmd + backtick switches windows.
- **Keyboards where the backtick is a dead key or sits elsewhere:** the shortcut works with the key left of 1, and with the key that types a backtick unless it is a dead key. AltGr never triggers it ([D-112](../../docs/decisions.md)).
- **Opened during an autopilot flight:** the flight pauses and goes on after `exit`; `open` replaces it, even just before it arrives.
- **Keys held when it opens:** they are let go, so the ship never moves by itself.
- **Opened on a shared link's page while the 3D is still loading:** it counts as using the page, so the page stays plain ([D-091](../../docs/decisions.md)).
- **Opened on the home page after scrolling past the hero:** the visitor is reading, so `open` goes to the plain page ([D-092](../../docs/decisions.md)); with the hero on screen it travels in space.
- **Back pressed twice quickly:** the first closes the terminal, the second acts on the place behind it.
- **Forward after closing it:** the terminal doesn't open again.
- **Autopilot menu open:** it closes when the terminal opens.
- **The terminal's files don't arrive:** a short notice says so and offers the map page; pressing `>_` again tries again. If only its font is missing, a system monospace font is used.
- **The 3D fails while the terminal is open:** the terminal stays open with its text, over the plain page for the same address, and the failure notice shows after it closes.
- **The plain header at 320 px wide:** the button fits without sideways scrolling, and the Map link and "Enter the universe" stay, on one row: under 900 px it reads "Enter" (D-113, D-115).
- **JavaScript off:** there is no `>_` button, and the plain pages hold all the content.

**Commands and output**

- **Empty line:** a new prompt, nothing else.
- **Capitals and extra spaces:** ignored in commands and names, since phones often add them.
- **HTML or script typed into the terminal:** printed as plain text, never run.
- **Very long input:** the command line takes at most 200 characters.
- **Hundreds of commands:** the oldest text drops off the top, so the terminal never slows down.
- **`cd` above the top folder:** stays at the top.
- **The same name in two folders:** the current folder wins; otherwise the full path is needed and the message says so.
- **Missing optional content or placeholder links:** left out or shown as plain text, as on the pages.
- **`ls` with options such as `-a`:** prints the normal list until feature 11.
- **Resize or rotation:** the console changes between laptop and phone layout, keeping its text, the folder, what is typed and the focus. Text already printed wraps again; drawings already printed may be cut at the edge until printed again.
- **A tablet with touch:** it gets the laptop's console, its keyboard opens only on a tap on the command line, and the console moves above it.
- **A window too short or narrow for the full console:** its screen shrinks. Under the size of a small tablet it is the phone layout, also at 200% and 400% zoom.
- **The tab is hidden:** the turning disk stops.

## Requirements *(mandatory)*

### Functional Requirements

**Opening and closing**

- **FR-001**: The terminal MUST open from a `>_` button in the hero, in the flight's top bar and in the header of every plain page ("`>_` Terminal" on a laptop, only the icon on a phone, always named "Terminal" for assistive technology, [D-105](../../docs/decisions.md)), and with Ctrl + backtick everywhere. While the flight area has the focus, the backtick alone MUST open it too, as F, E and C work there ([D-106](../../docs/decisions.md)); anywhere else a backtick alone does nothing special. The shortcut MUST be told with the button, to assistive technology too. It replaces the stand-ins of [D-056](../../docs/decisions.md) and [D-081](../../docs/decisions.md): Terminal no longer leads to the map page.
- **FR-002**: It MUST work the same over the hero, the free flight, an open card and every plain page, with or without 3D. Opening and closing MUST NOT change the address or the remembered view choice, and once it is closed, Back MUST lead where it led before the terminal was opened.
- **FR-003**: While it is open, everything behind it MUST be dimmed and out of reach of keyboard, pointer and assistive technology, and the flight MUST pause where it is. The page behind MUST NOT scroll or shift ([D-112](../../docs/decisions.md)). An open card steps aside while the terminal is open, and comes back where the visitor was reading it when the terminal closes, in whichever way ([D-104](../../docs/decisions.md)).
- **FR-004**: `exit`, Esc, the power key, Ctrl + backtick and Back MUST switch it off and return the focus to where it was. Back does nothing else while the terminal is open ([D-104](../../docs/decisions.md)). Esc in the terminal MUST NOT also take off or close anything behind it.
- **FR-005**: The console MUST rise and power on, and do the reverse on closing, as in [motion.md](../../docs/design/motion.md).
- **FR-006**: The first opening of a visit MUST play the boot log: a memory check, "LOADING UNIVERSE", the `patch` drawing and the hint. It takes at most 4 seconds, and any key or tap finishes it. Text, folder and command history stay until the page is reloaded and are never stored.

**The console**

- **FR-007**: On a laptop it MUST be the T4 console ([D-014](../../docs/decisions.md)) at size S2 ([D-101](../../docs/decisions.md)): cream housing, amber screen with about 16 lines of 80 characters, orange front panel with 12 ADDRESS lamps, 8 DATA lamps and 12 switches ([D-050](../../docs/decisions.md)), name plate, vents and a power key.
- **FR-008**: DATA lamps MUST show the bits of the last typed character, ADDRESS lamps the position in the command history, and switches MUST flick when a command runs.
- **FR-009**: On a phone it MUST be the P2 layout ([D-101](../../docs/decisions.md)) as described in story 3. The phone's keyboard MUST open only when the visitor taps the command line, never by itself or from a chip ([D-107](../../docs/decisions.md)). The layout comes without housing, ADDRESS lamps or switches. Those are decoration, so nothing is lost.

**The file system**

- **FR-010**: The folders MUST mirror the site's addresses and be built from the site's content: `about`, `stack`, `experience`, `contact`, `now` and the folders `projects`, `experiments`, `extras` and `dev` (with `null`). An item added to the content appears by itself; a place without content is not listed.
- **FR-011**: Names MUST be accepted as a full path (`/projects/project-1`), relative to the current folder (`../about`), or alone from any folder when only one place has that name. The names `ls` prints MUST be pressable: a folder opens as with `cd`, a place prints as with `cat`.

**Commands**

- **FR-012**: These commands MUST exist, and `help` MUST list them except `sudo` and `rm`, which are left to be found:

| Command | Result |
|---|---|
| `help` | The commands, each with a few words |
| `ls [folder]` | The folder's items with title and where they live |
| `cd <folder>` | Changes the folder and the prompt; nothing else moves ([D-103](../../docs/decisions.md)) |
| `cat <name>` | Prints the whole content as text and stays ([D-100](../../docs/decisions.md)) |
| `open <name>` | Powers off and goes there (FR-015 to FR-018) |
| `whoami` | Full name, nickname and the still tagline |
| `plot` | The shaded black hole; the disk turns for six seconds ([D-102](../../docs/decisions.md)) |
| `patch` | DIEGO✦ in big letters with the year ([D-102](../../docs/decisions.md)) |
| `echo "…"` | The text |
| `echo "…" > /dev/null` | `[ok] 0 bytes kept` |
| `date` | Today's date |
| `colophon` | The same text as the `/colophon` page |
| `history` | The commands typed so far, numbered |
| `clear` | Empties the screen |
| `reboot` | Plays the boot log again |
| `exit` | Powers off |
| `sudo …` | "diego is not in the sudoers file. This incident will be reported." |
| `rm -rf /` | A fake panic, then "nice try" |
| Anything else | `?SYNTAX ERROR` |

- **FR-013**: `cat` MUST print the same content as the place's card and plain page, read from the same place, so the three can never differ. Links in it MUST be usable. Pictures and clips are printed as their description.
- **FR-014**: Output MUST be wrapped at words to the width of the screen. A command's output MUST start at its first line when it is longer than the screen, with "MORE" until the end is reached. A drawing MUST never be wider than the screen, from 320 px up.

**Travelling with `open`**

- **FR-015**: In the universe, `open` MUST power the console off and then fly to the place and land with its card open, as a pick in the autopilot does ([D-089](../../docs/decisions.md)). From a card it takes off first. The address, history, focus and announcements follow feature 04's rules, as if the terminal had never been open: Back then leads to where the visitor was before.
- **FR-016**: From the hero, `open` MUST crossfade into the system, without the warp, and then fly and land.
- **FR-017**: On a plain page, and on the home page scrolled past the hero, `open` MUST go to the place's plain page and never start the 3D. Focus moves to that page's heading.
- **FR-018**: `open /dev/null` MUST open its plain page until feature 06 ([D-090](../../docs/decisions.md)). `open` with a folder, no name or an unknown name MUST print a helpful message and move nothing.

**Typing help**

- **FR-019**: ↑ and ↓ MUST go through the command history without losing what is being typed.
- **FR-020**: Tab MUST complete commands, folders and names when something is typed; with several matches it completes the common part, and a second Tab lists them ([D-108](../../docs/decisions.md)). On an empty command line Tab moves the focus as everywhere else, and Shift+Tab always does, so nobody is trapped.
- **FR-021**: On a phone, chips MUST offer `help`, `ls`, `whoami`, `plot`, `exit` and the current folder's items, `cd ..` inside a folder, and `open` with the last place read. A chip runs its command at once.

**Reduced motion**

- **FR-022**: With reduced motion the console MUST fade in and out in at most 250 ms, the boot log and the fake panic print at once, switches don't flick, and `plot` stays still. Lamps still change, since they show state. A change MUST apply at once, also while the terminal is open.

**Accessibility**

- **FR-023**: The terminal MUST be announced by name when it opens, take the focus (on a touch screen without opening the keyboard) and keep it inside until it closes. The command line MUST have a label, and output MUST be announced politely, once, in reading order.
- **FR-024**: Lamps, switches and screen effects MUST be hidden from assistive technology. Drawings MUST be announced as a short description, never character by character, and the turning disk MUST NOT announce anything.
- **FR-025**: The terminal MUST meet WCAG 2.2 AA in every state, also on the amber screen: contrast with the scan lines on, visible focus, 200% and 400% zoom, 320 px width, forced colours, and 44 px targets for buttons and chips on touch. Pressable names in the text need at least 24 px, since the chips do the same. No flash more than 3 times per second.
- **FR-026**: Every place MUST be readable with `ls` and `cat` alone, by keyboard alone and by touch alone.

**Budgets, privacy and failure**

- **FR-027**: Nothing of the terminal, its font included, may be downloaded before it is first opened. It MUST add at most 60 KB compressed, font included, and keep every budget in [quality.md](../../docs/engineering/quality.md): plain pages under 150 KB at first load, the world under 4 MB. On a plain page it MUST NOT download any 3D.
- **FR-028**: Opening it over the flight MUST NOT lower the frame rate under the device's target, and opening and closing it repeatedly MUST NOT make memory grow.
- **FR-029**: What visitors type MUST never leave the browser, never be stored, and never be treated as anything but text. Everything is served from the site itself.
- **FR-030**: A failure of the terminal MUST NOT break the page behind it: a short notice shows, with a link to the map page.

**Tests**

- **FR-031**: Pure logic MUST be tested first, as unit tests: reading a command line; paths and names; the folders built from the content; every command's output; how text and drawings fit the screen (the browser does the wrapping itself, [D-111](../../docs/decisions.md)); completion; history; lamp bits; and `cat` against the plain page's content for one place of each kind.
- **FR-032**: Browser tests at laptop size and as a phone with touch MUST cover: opening and closing in every way over the hero, the flight, a card and a plain page, with the focus going back; the boot log and skipping it; reading a long text to its end; the phone's keyboard staying closed until the command line is tapped; `open` from the hero, the flight, a card and a plain page, with address and Back; chips only on a phone; reduced motion; no download before the first opening, and no 3D on plain pages; no request while typing; and accessibility checks of the open terminal in both layouts.

### Key Entities

- **Console**: open or closed, booted or not in this visit, in its laptop or phone layout, with what was behind it when it opened.
- **Folder and place**: the site's content as a tree; a place has a name, a title, where it lives, an address and its text.
- **Command**: what was typed: a verb, a name or text, and its result (text, a drawing, a move to another place, or closing).
- **Screen text**: the lines printed so far in this visit, and the reading place.
- **Command history**: the commands of this visit and the position in it.
- **Chip**: a ready-made command, depending on the folder and the last place read.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On the test laptop the command line takes typing within 1.5 seconds of the first press on `>_`, and within 1 second later in the visit.
- **SC-002**: Every place on the site can be read in the terminal with at most three commands from the top folder, and its text matches its plain page.
- **SC-003**: On a phone, a visitor can open the terminal, read a project and fly to it with at most four taps and no typing.
- **SC-004**: After `open`, the card is readable within 7 seconds from the flight, and the plain page within 2 seconds on a plain page.
- **SC-005**: In every test run, closing the terminal leaves the address, the place, the card and the focus as they were before it opened.
- **SC-006**: A laptop shows at least 16 lines of about 80 characters, and a phone in portrait at least 15 lines, or 5 with its keyboard open ([D-114](../../docs/decisions.md)).
- **SC-007**: The terminal adds at most 60 KB compressed, 0 KB of it before the first opening, and typing causes no network requests.
- **SC-008**: Automated checks find no WCAG 2.2 AA violations in the open terminal at laptop and phone size, and every command works by keyboard alone.
- **SC-009**: With reduced motion, nothing moves except fades of at most 250 ms.
- **SC-010**: After ten openings and closings in a row, memory in use is back where it was after the first.
- **SC-011**: Diego confirms on a real laptop and phone that the console matches the picked study.

## Assumptions

- **`echo` without `> /dev/null`** prints its text, as a real shell does.
- **`date`** prints only the date. Tonight's sky comes with feature 09, and the terminal doesn't mention it before.
- **The void's effect** comes with feature 06; until then only the message prints.
- **The hint after `cat`** and the messages for wrong names are short, plain English.
- **The flight pauses** while the terminal is open, as it did behind the stand-in ([D-081](../../docs/decisions.md)); the dimmed picture stays visible on a laptop.
- **Content** stays bracketed placeholders until the real content arrives. The year in `patch` is the year the career started, from the same content.
- **No sound**; relay clacks and the screen's hum are feature 10.

## Dependencies

- **Feature 04:** landing by itself, the cards, take-off, the address rules, and the names of bodies and crafts.
- **Feature 03:** the flight and its pause, the autopilot, Continue flight's crossfade, the top bar.
- **Feature 02:** the hero and its actions, S3, the failure notice, the remembered view choice.
- **Feature 01:** the content and its check, the plain pages and their header, the colophon, the shared values (tokens), the reduced-motion switch.
- **Decisions:** D-014 (T4 and VT323), D-050 (lamps, switches), D-089 to D-092 (landing by itself, /dev/null, shared links, links while reading), D-097 (Terminal while a card is open), D-100 to D-103 (this feature's picks), D-104 to D-108 (Back and the open card, the header button, the shortcut, the phone's keyboard, Tab). It ends the Terminal stand-ins of D-056 and D-081, and replaces D-097's "Terminal closes the card first".
- **Outside data:** the VT323 font (SIL Open Font License), kept on the site itself and credited in the colophon.

## Out of Scope

`ls -a` and the secret command (11); the black hole eating the text of `echo` (06); tonight's sky in `date` (09); key and switch sounds (10); the trip to the black hole (06).
