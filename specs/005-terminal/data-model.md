# Data Model: Terminal

What the terminal keeps and works with. Reasons are in [research.md](./research.md); behaviour is in the [contracts](./contracts/). Nothing here is stored on the device.

## Terminal state

`src/state/terminal-store.ts`, a small vanilla store in every page's first load.

| Field | Type | Meaning |
|---|---|---|
| `phase` | `closed` · `loading` · `open` · `closing` | `loading` is only the first press of a visit, until the files are here |
| `paused` | boolean | Everything behind waits: from opening until closing starts or, when `open` closed the console, until the trip starts |
| `failed` | boolean | The last try to load, or the console itself, failed: the notice shows |
| `port` | `Port` or null | How the universe answers, while its scene is mounted |

```text
closed ──toggle──► loading ──files here──► open ──close──► closing ──gone──► closed
   ▲                  │ └─toggle─► closed                      │
   └──── failed ◄─────┘                                        └─toggle─► open
```

- `toggle()` in `closed` does nothing when the terminal may not open (below).
- **While `paused`:** the 3D doesn't draw, `html[data-terminal]` is set, an open card is invisible, the first flight's hint waits, and the page neither scrolls nor shifts.
- The last thing asked for wins: a toggle while `loading` cancels, a toggle while `closing` opens again, once the history step is gone.

### May it open?

No, and the press is forgotten, while any of these is true:
- the home page's loading screen is up;
- the journey is `warping`, `printing`, `landing`, `takingOff` or `returning`;
- a poster swap (S3), or an address change that the journey asked for, is still running. On a plain page, another page may be loading: the terminal opens, and closes when that page arrives (O12).

If the 3D is loading behind a page (a shared link, or "Enter the universe" was pressed), opening gives that up: the page stays plain (D-091).

### Port

| Member | Answer |
|---|---|
| `ready()` | Whether the journey and the address are at rest, so the terminal may open. `src/universe/address.ts` answers for the address |
| `here()` | Where `open` would start from: `{ space: true, at }`, with the place whose card is open or null; null itself when a page shows (also the home page scrolled past the hero, and a parked flight) |
| `go(path)` | Starts the trip to a page of the site and returns true, or returns false when a page shows |
| `showMap()` | Parks the flight and shows the plain map (the failure notice's link). False when not flying |

## History step

| Field | Type | Meaning |
|---|---|---|
| `spTerminal` | `true` in the history entry's state | This step belongs to the terminal |
| `stepped` | boolean, in memory | Our step is the current one |

Invariants:
- `stepped` is true exactly while the terminal is `open`, and there is never more than one step.
- Before any address change the terminal asks for, the step is gone.
- A marked step reached while `closed` (after a reload, or by Forward) is left at once with one `history.back()`.

## Session

`src/terminal/session.ts`, in memory from the first opening until the page is reloaded.

| Field | Type | Rules |
|---|---|---|
| `booted` | boolean | The boot log has played in this visit |
| `cwd` | folder path | Starts at `/`; always an existing folder |
| `blocks` | list of `Block` | At most 200; the oldest drop off |
| `history` | list of strings | Commands as typed, trimmed; empty lines aren't kept; at most 200 |
| `position` | number | 0 to `history.length`; `history.length` is the new line |
| `draft` | string | What was being typed before ↑, given back by ↓; also kept over closing |
| `lastRead` | place path or null | The place the last command read, null after any other command: `open` with it is the first chip on a phone |

## Block

One command and its result, or the boot log.

| Field | Type | Rules |
|---|---|---|
| `id` | number | Grows; the key on screen |
| `cwd` | folder path or null | The folder it ran in, which its prompt shows; null for the boot log |
| `command` | string | As typed |
| `lines` | list of `Line` | |

**Line**, one of:

| Kind | Holds | Drawn as |
|---|---|---|
| `text` | `parts`, a `tone` (`normal`, `bright`, `dim`), an `indent` (0 to 2), `caps` when drawn in capitals, a `mark` (`*` or a number) for an item | A paragraph that wraps; an item hangs at its mark |
| `row` | `name` (a part), `note` | Name and note side by side, or stacked under 48 columns |
| `gap` | – | An empty line |
| `drawing` | `name` (`plot` or `patch`), `alt` | An image with its description |

**Part**, one of: plain text · `{ run, text }`, a pressable command · `{ href, text }`, a link that has passed `safeHref` (a placeholder or unsafe address is plain text).

## File system

`src/terminal/tree.ts`, built from `content/` once per visit.

| Entity | Fields | Rules |
|---|---|---|
| **Folder** | `path`, `items` | `/`, `/projects`, `/experiments`, `/extras`, `/dev`. An empty folder is left out |
| **Place** | `path`, `name`, `title`, `where` | `path` is its address; `name` is the last part of it; `where` is the same text as the hover label (`src/lib/where.ts`), and for a project its mission |

- Order: as the feature doc lists the top folder; inside a folder, the site's own order (`content/index.ts`).
- Places come from `src/lib/destinations.ts`, so an item added to the content appears by itself. About, Contact and `/dev/null` are always there; Stack, Experience and Now only with content.

**Resolving a name** gives a folder, a place, `unknown`, or `ambiguous` with the choices:
1. Lower-case it and trim it. Empty, `/` and `~` are the top folder.
2. A path that starts with `/` or `~/` is read from the top, any other from `cwd`. `.` and `..` work, and `..` at the top stays there.
3. If nothing matches and the name has no `/`, look for that name in every folder: one hit is it, several are `ambiguous`.

## Command

`parse(line)` returns `{ verb, args, text, redirect }`.

- At most 200 characters. Extra spaces are ignored and the verb is lower-cased.
- `text` is what follows the verb, as typed, without one pair of surrounding quotes (straight or curly, since phones type curly ones).
- `redirect` is what follows the last `>` outside quotes, or null.

`run(command, context)` returns a **Result**: `lines`, plus at most one effect.

| Effect | Then |
|---|---|
| `cd` | `cwd` changes |
| `read` + place | `lastRead` changes |
| `clear` · `reboot` | The screen empties; `reboot` plays the boot log |
| `open` + address | Print, wait, power off, travel ([travel](./contracts/overlay.md#travelling)) |
| `exit` | Power off |
| `animate` + `plot` or `panic` | The disk turns, or the lines come in steps |

`run` is pure: the date, the content, the current folder and where the visitor is (`here`: in space or not, and the place) are handed in.

## Place text

`placeText(path)` returns the lines of a place, in this order; missing optional content is left out.

| Place | Lines |
|---|---|
| Every place | Title (bright) · kicker or where it lives (dim capitals) · meta (dim) |
| Project | Tagline · media as `[image: alt]` or `[clip: alt]` · summary · Highlights · Instruments · Stack · Links |
| Experiment | Summary · Stack · link |
| Extra | Summary · link |
| Experience | For each role: motto, title and company, dates and place, summary, Shipped, Stack |
| Stack | For each level, each category and its tools |
| About | Bio · tagline in full · links |
| Contact | Links |
| Now | Updated on · for each item: kind, title, since and progress, note |
| `/dev/null` | For each entry: name, years and last commit, why it was abandoned, lessons |
| `colophon` (a command) | For each section, its items with their notes |

A link prints its label as the link, and after it the address without `https://` or `mailto:`. The last line offers `open <name>`.

**Rule:** every string from `content/` that the plain page shows is in this text, and the text has no content the page lacks.

## Lamps

`bits(value, width)` returns that many booleans, highest bit first.

| Lamps | Value | Width |
|---|---|---|
| DATA | Code of the last character typed, its lowest 8 bits | 8 |
| ADDRESS | `position` | 12 |

## Tokens

New file `tokens/terminal.json` → `tokens/generated/terminal.css` and `terminal.ts`, imported only by `src/terminal/`.

| Group | Values |
|---|---|
| Colours | `glass #170e03`, `amber #ffb347`, `bright #ffe2a8`, `dim #e0a54e`, `glow`, `lampOff #7d3a10`, `bezel #dccca6`, scan line, edge and highlight |
| Contrast pairs | `amber`, `bright` and `dim` on `glass`, at least 4.5:1 also under a scan line; `ink` on `bezel` |
| Sizes | Console 800 px, screen 430 px, text 21/23 px on a laptop and 20/22 px on a phone, rows with names 24 px, margins, the 260 px limit |
| Times (ms) | Power-on 750 after 300 · power-off 400, then the sink from 300 · switch 180 · boot line 230, drawing line 45 · `plot` 6,000 at 90 · panic step 420, end 900 · before travelling 400 |
| Limits | 200 characters, 200 blocks, 200 commands, 24 to 62 columns for `plot` |

The console's rise and the reduced-motion fade use the site's own `open` (550 ms) and `reduced` (250 ms).
