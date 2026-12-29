# Research: Real-time sky

Phase 0 of [plan.md](./plan.md). Measured on 2026-12-28 with the two studies' own code and data.

## R1 · Where the star positions come from

**Decision:** Wikidata, which is public domain (CC0). A script we run by hand (`pnpm sky:data`) asks for every star in the Bright Star Catalogue's numbering with its position, brightness and colour, keeps those down to magnitude 6, and writes one generated file into the repo. The build and the site never contact Wikidata.

**Measured:** 4,936 stars in 6 bytes each (right ascension, declination, brightness, colour): 23.6 KB compressed, of 60 KB allowed.

**Why:** [D-030](../../docs/decisions.md) asks for a free public catalogue. The Yale catalogue's terms of use are unclear. Wikidata's are not.

**Care needed:** 18 stars have no usable brightness there, and a few double stars are listed as two. The script holds those values by hand, with a comment each. A test checks the 20 brightest stars against fixed positions.

**Turned down:** the Yale catalogue (terms).

## R2 · Where the Moon and the planets are

**Decision:** our own formulas instead of the library astronomy-engine. The solar system of feature 04 already computes the planets (`src/universe/logic/ephemeris.ts`). It gains the tilt of each orbit and a short series for the Moon. The library becomes a development tool: the tests compare our results with it.

**Measured** over 1,500 random places and dates from 2026 to 2040, against astronomy-engine, which itself agreed with NASA's JPL within 0.01° in the study:

| | Largest difference | Allowed |
|---|---|---|
| Stars | 0.003° | 1° |
| Sun | 0.02° | – |
| Mercury, Venus, Jupiter | 0.07° | 1° |
| Saturn | 0.11° | 1° |
| Moon | 0.13° | 1° |
| Mars | 0.16° | 1° |
| The Moon's lit part | 0.9 percentage points | 2 |

**Why:** the library is 37.8 KB compressed, ours about 1.7 KB. The plain page and the terminal's `date` need the same calculation, so the library would be most of what they download. One source for the planets also means that the solar system and the sky can't disagree.

**Limits:** good from 1800 to 2050, as the solar system is. The bending of light near the horizon is left out, as the spec allows.

**Changes [D-019](../../docs/decisions.md),** so it needs Diego. **Turned down:** the library in the browser. It is more exact than anyone can see here, at twenty times the size.

## R3 · From the time zone to a place

**Decision:** two parts.

- **The name on the sign** is the last part of the browser's zone name (`America/La_Paz` → "La Paz"), plus a list of about 18 old spellings (`Asia/Calcutta` → "Kolkata"). It needs no data, so the sign can show it before anything of the sky is loaded.
- **Latitude and longitude** come from a generated table of all 489 zone names, old ones included, made from the public-domain time zone database (version 2026f). One decimal, 4.5 KB compressed. It loads with the sky.

**Checked:** all 418 zones a browser can report have a place. `UTC`, `Etc/…` and names not in the list become Greenwich, on the sign and in the caption.

**Edge:** a zone created after our table would show its city on the sign and Greenwich in the caption. The sign follows the caption once the sky's files are there. The table is renewed with the same script.

## R4 · Where the sky lives

**Decision:** the sky isn't a third scene. It is a second area of the Observatory, as `/dev/null` is a second area of the solar system ([D-119](../../docs/decisions.md)). The hill, the dome, the mast, the dish and the telescope stay mounted and are the same objects on both screens. The black hole, the made-up stars and the rock are hidden while the visitor is in the sky.

**Why:** the constitution allows one mounted scene at a time, and [D-140](../../docs/decisions.md) wants the hill to stay in place while everything behind it changes. With two scenes, both would have to be mounted during the turn, with two copies of the hill.

**Memory:** the sky's canvas is given back when the visitor is on the hill again; the numbers stay for a quick second visit.

**Turned down:** a scene of its own (breaks the rule, or needs a cut where the turn should be).

## R5 · What draws the stars

**Decision:** a 2D canvas that lies behind the 3D canvas. The 3D canvas is already clear wherever there is sky, so the hill and the observatory cover the stars by themselves. The stars, the lines, the Moon, the planets, the names and the skills are all drawn there, with the code of the picked study.

**Measured,** turning all the time, all 4,936 stars:

| Layout | Processor | Frames per second | Longest frame |
|---|---|---|---|
| Laptop, double pixels | full, and 4 times slower | 60 | 17 ms |
| Phone, triple pixels | 4 and 6 times slower | 60 | 17 ms |

This slows only the processor. The graphics part of a real phone still has to be tried (the gate after US1).

**Why:** the picked render is exactly this ([D-048](../../docs/decisions.md)): lines that stop short of their stars, and the shapes of the planets. In 3D, lines are one device pixel wide, so they would nearly vanish on a phone. The hero draws its letters the same way ([D-060](../../docs/decisions.md)).

**If a phone misses 30 frames per second:** first fewer stars and no twinkling, which the device tiers already allow. Then only the stars would move to one 3D point cloud with the same lens; the rest stays.

**Changes** the two lines about stars and skill lines in `docs/design/world-3d.md`, which name 3D points and lines.

## R6 · The lens

**Decision:** the study's: a stereographic projection. It keeps every shape true, also at 120°. The horizon curves a little and sits at the hill's ridge. Looking up moves the lens's centre by half the angle, and the hill sinks by the distance the horizon moved. The view goes up to 82°, where the top of the sky is well inside the picture.

**How it stays cheap:** a star's direction is fixed. Each frame, one 3 × 3 turn holds the place, the moment and the view, so the sky keeps up with the time at no extra cost. The Moon and the planets are worked out again once a minute.

**Testable without a screen:** the lens and its reverse are pure functions, so SC-002 is a unit test, plus one browser test that looks for ten stars at their expected pixels.

## R7 · The turn

**Decision:** one number runs from 0 (the hill) to 1 (the sky) in 1.3 s, and back in 1.04 s, as in the study. The black hole, the made-up stars and the hero's name, tagline and buttons slide out to the left by that share of the stage's width. The real sky comes in from the right. The hill doesn't move. Turning back in the middle starts from where the number is.

**The page can't jump:** hiding the scrollbar makes the window about 15 px wider on Windows, and the hill is placed by the window's width. So the picture only grows at its right edge: the 3D camera and the lens draw the extra strip and everything else keeps its place. A real change of size lays everything out again, as today.

**On a phone** the sky keeps the height of the hero's stage, so the address bar changes nothing.

**The depth effect:** on the landing page the camera nudge moves the hill by up to 28 px. The nudge is multiplied by 1 minus the turn's number, so it has faded out when the sky is there ([D-145](../../docs/decisions.md)). On the landing page the sign's line follows the telescope's point on the screen.

**Loop:** the name's loop pauses while it is out of the picture and goes on afterwards.

## R8 · Addresses

**Decision:** the address leads on the way back and follows on the way in, as for the flight. Rules in [contracts/routes.md](./contracts/routes.md).

- **In:** the turn plays while the landing page's HTML is still there, because the name has to slide out. Then `/sky` is added to the history.
- **Back:** the address changes to `/` first, so the name's HTML is there again, and then the turn plays.
- **Shared link:** feature 04's way (S4, and the page wins if somebody is reading). The dots show the 2D canvas and the 3D canvas together.
- **Forward from the landing page:** the plain page with "Enter the universe" on offer, as for every address (rule 29 there).

**Known limit:** the browser's Back during the 1.3 s of the turn does what it does on the landing page, because `/sky` isn't in the history yet. Launch has had the same limit since feature 03. Esc and "Diegox" turn back.

**Turned down:** changing the address at the start of the turn. Next.js would take the hero away in the middle of the picture.

## R9 · The way from the flight

**Decision:** "Tonight's sky" is an entry of the autopilot's menu, not a destination: nobody lands there, and it has no patch or card. Picking it changes the address to `/sky`, and the usual return starts. The warp already waits for the new scene's first frame; here it waits for the sky's as well. If the files fail, the trip ends at the hill, and the page at `/sky` shows with its message.

**Why not a destination:** the list of destinations feeds landings, "Continue flight", the missions and the land prompt. Each of them would need an exception.

## R10 · Loading

**Decision:** three files, none of them in any page's first load or in the universe's own list.

| File | Holds | Compressed | Needed by |
|---|---|---|---|
| Tonight | formulas, time zones, the figures with their own stars, the words | about 11 KB | the page, the terminal, the sky |
| Stars | the 4,936 stars | 23.6 KB | the sky |
| Screen | lens, drawing, bar, strip, skills, styles | about 12 KB (the drawing alone is 4 KB in the study) | the sky |

Together about 46 KB of 120 KB. Tonight is measured in parts (figures 2.8, zones 4.5, formulas 1.7 KB); the screen is an estimate.

They start to load when the visitor points at or focuses the sign or the observatory, presses it, arrives at `/sky`, or picks the sky in the autopilot. `date` and `cat sky` and the plain page load only the first.

**The stars are a script, not a data file:** the browser caches it for good, a damaged file can't be half read, and no header changes. `pnpm check:size` gets a "Sky" line that finds the files by a marker, as for the terminal. The star file has a marker of its own. The planets' formulas are shared with the solar system and may end up in a file of both: only files that carry one of the sky's markers have to stay out of the other lists.

## R11 · The sign

**Decision:** the sign and its line belong to the universe's files, and are put into an empty place in the hero. The landing page's own first load then grows by a few bytes, not by the sign.

The sign is a normal link to `/sky`. A click with a modifier key is the browser's. The observatory beside it reacts to the mouse and to touch only. It isn't a second stop for the keyboard or a screen reader, because it does the same as the sign.

**The breath** is a scale on the telescope along its tube, from the point where it leaves the dome: 7 % and 1.6 s, from the tokens. The slow sway of today stops while it breathes, and in the sky.

## R12 · `date` in the terminal

**Decision:** the command prints the date at once, as today. Then the console loads Tonight and adds the summary to the same block. If it fails, the date stands alone; `cat sky` says that the sky can't be worked out.

**Why:** commands are plain functions that answer at once, and they stay that way. The terminal grows by about 1 KB (37.9 of 60 KB today).

## R13 · The exact location

**Decision:** the browser's own location request, once per press: rough accuracy, a time limit, and a position up to ten minutes old is fine. The answer goes into a variable in memory and nowhere else. The page's security rules already allow it for the site itself.

**After a refusal** the browser may answer every later press at once with "no". The message then says that it is blocked in the browser. Both answers carry the same error, so the button first asks the browser for the permission's state, which shows no question; where the browser can't tell, it counts as refused. The time limit starts when the visitor has said yes; the question itself may stay open.

**Tests** watch every request, the storage and the address while a made-up position is given.

## R14 · The skills' shapes

**Decision:** the study's shapes and places, chosen by the number of items and the order of the categories, not by their names. For four there is one new shape; six and more run to and fro in up to four rows, which then grow sideways. So a new tool needs no other change (FR-021).

**Checked by a test,** not by eye: every item appears once, and no two labels overlap at laptop and phone size, with the real content and with a longer made-up list.

## R15 · Five figures everywhere

**Measured:** for all 418 places with their own position, at every hour of four days spread over 2027 (40,128 moments), at least 17 whole figures are above the horizon. SC-003 asks for five. The 55 figures of the study stay as they are.
