# Quickstart: Checking Feature 02

How to prove the feature works. Expected results are in the [spec](./spec.md) and the [contracts](./contracts/).

## Setup

Needs Node 26 and pnpm 12.

```bash
pnpm install
pnpm exec playwright install chromium
pnpm build && pnpm start      # http://localhost:4173
```

## Automated

```bash
pnpm lint && pnpm typecheck && pnpm test
pnpm check:size                # page sizes, hero < 1 MB, no 3D code in any first load
pnpm test:e2e tests/e2e/<file> # only what the change touches; CI runs everything
```

The universe tests make headless Chromium report a desktop GPU name and allow its software renderer, which the device check otherwise refuses ([research.md, R8](./research.md)). Tests without that setup (feature 01's) see a device that can't run the universe.

## Scenarios

| # | Do this | Expect | Covers |
|---|---|---|---|
| 1 | Open `/` with a slowed connection (DevTools "Fast 4G") and watch the first second | Name and tagline paint first. No universe file is requested before first paint. The ring and countdown follow the download; at T–00 the patch stamps and the loading screen fades out; only then does the hero fade in, with no frame showing both (D-072) | US1, SC-001 |
| 2 | Same, throttled to "Slow 3G" | "continue in plain view" appears after 8 s. Picking it shows plain view; a reload tries the universe again | US1, D-058 |
| 3 | Step one loop with the test clock (`hero.spec.ts`) | Phases at 0, 5, 8.5 and 9.5 s, ✦ pulled first, asteroid from the upper left, letters back from the middle by 10.8 s, whole ≥ 4 s of every 12 | US2, SC-003 |
| 4 | Tab through the hero; run axe on the hero and the loading screen | Launch, Terminal, plain view in that order; no violations; the screen reader hears the name, "Diegox", the tagline and three actions once | US2, SC-007 |
| 5 | Scroll down from the hero (universe mode) | The same sections as plain view, reachable by Tab; the scene pauses (`data-universe` stays `ready`, no frames drawn) | US2, D-057 |
| 6 | Press Launch, then Terminal | Launch scrolls to Projects and focuses its heading; Terminal opens `/system` with S3. A reload of `/` still opens the hero | US2, D-056 |
| 7 | Press "plain view", reload, open three pages (record requests) | Plain everywhere, "Plain view on" announced, zero universe files requested | US3, SC-005 |
| 8 | Press "Enter the universe" on `/about` | S3 to `/`, the hero loads, "Universe on" announced; a reload keeps it | US3 |
| 9 | Force a lost context, then a crash, then a failed download (`failure.spec.ts`) | The plain page for the same address within 1 s, the notice and "try again"; a reload starts the universe again (choice unchanged); no canvas left after the failure | US4, SC-006, SC-010 |
| 10 | Emulate data saver (and `2g`), first with no choice, then with `sp:view=universe` | No choice: plain with "Enter the universe". Remembered universe: starts, one tier lower | US4, D-059 |
| 11 | Move the pointer across the hero, near the black hole, then out of the window | Name layer moves ≤ 16.8 px across (28 × 0.6); the loop speeds up near the hole (up to 1.6×); everything returns to rest | US5 |
| 12 | Phone size: dispatch tilt events; drag sideways on the sky; scroll vertically | Tilt moves the layers; the drag turns the view a little; vertical scroll still works | US5 |
| 13 | Turn on reduced motion (device setting, then the footer switch mid-loop) | Name whole at once, ✦ glows, no parallax, still disk; switches are 250 ms fades | FR-025, SC-008 |
| 14 | `pnpm check:size` after a build | Hero under 1 MB (about 280 KB expected), first load under 150 KB, no 3D code in any first load | SC-002 |
| 15 | Watch the tagline in the hero for 10 s, then turn on reduced motion, then switch to plain view; repeat at 320 px | Each phrase stays whole for 3 s, then is erased and the next typed, with a blinking sun cursor; stops on the first phrase with no cursor; plain view shows the still line, and its About section every phrase (also with JavaScript off, D-066); nothing moves when the typed line appears; one line inside the screen at 320 px (FR-032, D-070) | US2 |

## By hand, on real devices

| Check | Where |
|---|---|
| The hero looks like the picked study and the review picks (D-053, D-055, D-063 to D-071): hill, observatory with its antennas and refractor, black hole E with the narrower disk and the arc joining it without a seam, the constellations and three planets, loop, asteroid, the typed tagline | Laptop and phone (SC-009) |
| Frame rate: 60 fps on the laptop, 30+ fps on the mid-range phone, with the tier shown in the dev overlay | Laptop and Android phone (SC-004) |
| iPhone: the first tap on the hero asks for tilt permission; allowed → tilt parallax; refused → idle drift | iPhone, Safari |
| Lost context on a real GPU: in the browser console, call `loseContext()` from the `WEBGL_lose_context` extension on the hero canvas | Laptop: the plain page, the notice and "try again" appear; "try again" brings the hero back |
