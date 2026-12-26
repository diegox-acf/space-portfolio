# Research: Terminal

Phase 0 of [plan.md](./plan.md). Each entry says what was decided, why, and what was turned down. "Measured" means tried on the built site on 2026-12-25; "not tried yet" is said where it applies.

## R1 · Loading on the first press

**Decision:** the console is one module, `src/terminal/console.tsx`, reached only through a dynamic `import()` in a small host in the root layout. It imports its own stylesheet, `terminal.css`, which holds the font's `@font-face`.

**Measured** with a throwaway console that imported all of the site's content, a stylesheet and the font:

| Question | Result |
|---|---|
| What does one press fetch? | One script, one stylesheet, one font. The import lists exactly those chunks |
| Do pages mention them? | No: not in the HTML of the home, About or a project page |
| Does the 3D's file list change? | No |
| 3D code in the script? | None |
| First load | Home 129.3 → 130.0 KB, other pages 125.5 → 125.6 KB, with a bare host. The real one is planned at about 1.5 KB; the limit is 150 KB |

**Expected size** (limit 60 KB): font 17.5 KB and today's content with the shared helpers 3 KB (both measured), code and styles about 15 KB (the study's are 13 KB). **About 36 KB**, which leaves room for the real texts, several KB longer than today's placeholders.

**Turned down:** `next/font` (it writes its classes and font rules for the page that uses it, and we want nothing outside the lazy stylesheet); preloading on hover (FR-027 says nothing before the first opening); styles in `globals.css` (every page would download them).

**Not tried yet:** a second press after a failed download. The System's chunk already does this (feature 003, R1), and a test covers it here.

## R2 · Back closes the terminal

**Decision:** opening adds one history step at the same address with `history.pushState({ spTerminal: true }, '')`. Back removes it, and the terminal closes. Closing any other way calls `history.back()` first.

**Why it is safe:** Next.js 16.5.2 wraps `pushState`. Without an address it only copies its own state into the new step and starts no navigation. On Back it restores the same page.

**Measured** on the built site, all as wanted:

| Where | Checked |
|---|---|
| Plain page, scrolled | Opening and Back keep the page, its scroll position and its elements; no request, no reload; the next Back leaves the page |
| Flight | Back stays in flight; the next Back leads to the hero |
| Open card | Back keeps the card open; **two quick Backs** close the terminal and then take off to `/system`; the next Back leads to the hero |
| After closing with `history.back()` | Landing pushes its address, and take-off goes back to `/system` (feature 004 rules 3 and 4) |
| Reload while open | The mark stays on the step |

**Two leftovers, handled by the host:** after a reload the terminal is closed but its step is still there, and Forward can reach a closed terminal's step. In both cases the host sees the mark and goes back once. So Forward does nothing, and no Back press is ever lost.

**Not tried yet:** the step back after a reload, above all on an address where the 3D is loading behind the page. It is the first browser test to write.

**Accepted:** opening the terminal clears what Forward would have reached, as following a link does.

**Turned down:** the browser's CloseWatcher alone (it answers close requests such as Esc and Android's back gesture, not a laptop's Back button, and not every browser has it); an address of its own such as `?terminal` (D-104 says the address doesn't change); no history step (Back would leave the place, which D-104 rules out).

## R3 · A native modal dialog

**Decision:** `<dialog>` with `showModal()`, as large as the window, holding the dim layer and the console.

**Why:** the browser puts everything else out of reach, for keyboard, pointer and assistive technology, without touching the `inert` marks that the flight already sets on the page (feature 003). It also sits above every layer.

**What follows from it:**
- The page's own grain is under the dialog, so the console's housing draws the same grain itself.
- The site's live region is out of reach while it is open. Nothing needs it then: the flight is paused. If the 3D fails meanwhile, its notice is announced after closing.
- Android's back gesture and Esc arrive as the dialog's `cancel` event. It is stopped and our own closing runs. If a browser closes the dialog anyway, `close` cleans up at once.
- Focus returns to the element that had it; if that is gone or hidden, to the card's heading, the flight area, or the page's heading, in that order.
- jsdom has no `showModal`: component tests use a small stand-in.

**Turned down:** a second hand-made dialog like the landing card's (it would need its own `inert` marks, which clash with the flight's).

## R4 · Pausing what is behind

**Decision:** an "is it open" flag in a small store. The 3D's frame driver already stops when `idle()` is true; the flag joins that check. The journey's phase doesn't change.

**Why not `park()`:** parking hides the scene and shows the plain page, and the address rules act on it. The terminal needs the dimmed picture to stay and nothing else to move.

- The driver's own resume step already restarts the clocks and the frame-rate monitor, so the pause isn't counted as a slow frame.
- Held keys and touches are let go, with the code that landing uses.
- With `open`, the pause lasts until the trip starts. The console takes 0.7 s to switch off, and an autopilot flight that went on meanwhile could land somewhere else; the journey then refuses the new trip.
- A modal dialog doesn't stop the page behind it from scrolling, so the page's scrolling is locked too, without its scrollbar's space changing.
- An open card is made invisible, not removed, so it keeps its scroll position, role tab and state.
- The console's animations are CSS transforms and opacity, and the 3D draws nothing while they run (FR-028).

## R5 · `open` and the journey

**Decision:** the universe registers a small "port" in the store while its scene is mounted: `ready()`, `here()`, `go(path)` and `showMap()` (`src/universe/terminal-port.ts`). `here()` tells the terminal what to print before it leaves. The terminal asks it to go; if there is no port or it says no, the terminal opens the plain page.

| Where | `go(path)` uses |
|---|---|
| Hero on screen | `continueFlight(id)`: crossfade, autopilot, landing (D-057, D-089) |
| Flight | `fly(id)` |
| Card at another place | `takeOff(id)`, as Next mission does |
| Card at the same place | Nothing: closing shows it |
| `/dev/null` | The S3 page swap the autopilot uses (rule 15) |
| Hero scrolled past, plain page, parked flight | Says no: `router.push`, then focus on the page's heading |

**Order:** the line "AUTOPILOT ENGAGED" for 0.4 s, then the power-off (0.7 s) while the history step is removed, then `go`. So the journey starts from the same history as if the terminal had never been open (FR-015). Estimated 5.7 s from Enter to a readable card in flight (limit 7 s, SC-004).

**Why a port:** the terminal's code must not import anything 3D, and every address rule stays in the universe, where it is tested.

**Turned down:** the terminal calling the journey store itself (it would copy the rules for `/dev/null`, parking and the hero).

## R6 · `cat` says what the page says

**Decision:** the terminal builds each place's text from the same `content/` objects and the same label tables as the cards. The tables (kinds of extra, levels and categories of the stack, section and link names, kickers, "where it lives") move out of the card components and `world.ts` into `src/lib/`, with no change in behaviour.

**Formatted text:** the bio, project summaries and role summaries are Markdown. The site's Markdown library is about 30 KB (feature 004, R10), half this feature's budget. A reader of our own covers what our content rules allow: paragraphs, line breaks, bold, italic, code, links and lists. Anything else prints as its text.

**What keeps them equal:** for every place, a test renders the real plain page and compares its strings with `cat`'s. Another compares our reader with the library on every Markdown field in `content/` and on samples. If future content uses something the reader can't read, CI fails and names the field.

**Turned down:** shipping `react-markdown`; reading the page's HTML over the network (SC-007 allows no requests while typing); converting Markdown during the build (a second copy of the content to keep in step).

## R7 · Text on the screen

**Decision:** the browser wraps the text. The session keeps what was printed as blocks of paragraphs, rows and drawings, not as finished lines.

**Why:** paragraphs stay whole, so screen readers read sentences and not fragments, and text wraps again by itself when the window or the font changes.

**What code decides, and unit tests check:** how many columns fit; whether a row of `ls` fits on one line or needs two; the size of the drawings; where the screen starts after a command. FR-031 lists "wrapping" among the pure logic: this is how the plan reads it.

- **Reading place:** a command longer than the screen starts at its own first line, else the screen shows the end. "MORE" shows while text is left below.
- **Limit:** the last 200 commands stay on screen. Older ones drop off the top.
- **Tab stops:** pressable names in earlier commands leave the Tab order, so Tab never walks through hundreds of them. They can still be pressed, and typed.

## R8 · Drawings

**Decision:** the study's formulas, as pure functions of the number of columns. `plot` is at most 62 columns wide and scales down. `patch` is 36 wide and drops its rule under 40 columns; under 36 it is one line, `* DIEGO *`. It starts at the left edge, in line with the text under it (the study had one column of margin).

**VT323's ligatures** ("fi", "ff") break the grid. They must be turned off after the `font` shorthand, which resets them. Found in the study.

**The disk** redraws about every 90 ms for six seconds. It stops at a key, a tap, a new command, a hidden tab or closing.

## R9 · The amber screen's colours

**The conflict:** the picked console ([D-014](../../docs/decisions.md), D-101) has amber text on dark brown glass with a soft glow, scan lines and a darker edge. The art rules and constitution II allow only P1 colours and no glow or gloss.

**Decision (agreed with Diego in the outline):** an exception, for the terminal's screen and its lamps only. The colours live in their own file, `tokens/terminal.json`, whose output is loaded only by the terminal. So no page, card or scene can use them by accident.

**Contrast** (computed; the lowest is where a scan line crosses a letter):

| Text | Colour | On clear glass | Under a scan line |
|---|---|---|---|
| Normal | `#ffb347` | 10.7:1 | 5.7:1 |
| Headings, prompt, names | `#ffe2a8` | 15.2:1 | 7.8:1 |
| Secondary | `#e0a54e` | 8.8:1 | 4.7:1 |

The study's secondary colour, `#d79a45`, falls to 4.3:1 under a scan line, below the 4.5:1 we need, so it is slightly lighter here.

**Turned down:** P1's `sun` on `void` without glow (14.2:1, but not the look Diego picked twice); adding the ambers to P1 (then the whole site could use them).

## R10 · The font

**Decision:** VT323's Latin file (17.9 KB, woff2) is copied into `src/terminal/` with its licence, and credited in the colophon. Source: Google Fonts version 18, from `github.com/phoikoi/VT323`. The licence is SIL OFL 1.1 with no reserved name.

- It has no ✦, → or accents beyond Latin-1. The drawings use only plain characters. In content, a missing character falls back to the system monospace.
- The terminal starts loading the font at once and measures its columns again when it arrives. If it never does, everything works in the system monospace.

**Turned down:** the `@fontsource/vt323` package (a dependency for one file that never changes); fetching it from Google (constitution VIII).

## R11 · The phone's keyboard

**Decision:**
- On a touch screen, focus goes to the text when the terminal opens, not to the command line, so the keyboard stays closed (D-107). Chips don't take the focus.
- The dialog follows `visualViewport` (its height and offset), so the command line and chips sit right above the keyboard. While the visitor has pinch-zoomed it takes the height without the zoom, or zooming would shrink the console.
- The reading place is kept: if the last line was visible, it stays visible; otherwise the first visible line stays.
- Under 260 px of visible height (a phone on its side with the keyboard open) the chips and the lamp strip step aside, and Off moves to the end of the command line's row. Three lines then need about 125 px instead of 180.
- The text is 20 px, so iPhones don't zoom in on the command line.

**Turned down:** `interactive-widget=resizes-content` in the page's viewport tag (it changes every page, and not every browser follows it).

**Not tried yet:** real keyboards. Playwright can't open one, so tests fake the viewport's change, and Diego checks an iPhone or Android phone.

## R12 · Screen readers

**Decision:** the text is a `role="log"` region, polite. Each command's result is added in one go, so it is read once and in order. The boot log is hidden from assistive technology; the dialog's description says "Type help for commands" instead. Drawings are one image with a short description, and the turning disk changes only hidden text.

## R13 · Failures

| Failure | What happens |
|---|---|
| Script or styles don't arrive | The history step is removed. A notice says "The terminal didn't load", with a link to the map. The next press tries again |
| Only the font is missing | System monospace |
| The console crashes | An error boundary closes it, and the same notice shows |
| The 3D fails while it is open | The terminal stays, now over the plain page. The 3D's notice shows after closing |

**The map link in flight** can't be an ordinary link, since the address is already `/system`. It uses what the Terminal button did until now: park, and swap to the plain map.

## R14 · Dependencies and page policy

**No change to either.** The stylesheet and the font come from the site itself, which `style-src 'self'` and `font-src 'self'` allow. The visible height is set as a CSS variable from script, which the policy allows, as the landing card does.
