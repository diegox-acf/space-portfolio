# Quickstart: Sound

Prerequisites: `pnpm install`, `pnpm build`, `pnpm start` (port 4173). The moments are in [contracts/moments.md](./contracts/moments.md), the controls in [contracts/controls.md](./contracts/controls.md).

## Automatic

| Command | Proves |
|---|---|
| `pnpm test sound` | The choice, the gate's rules, every moment with its early end, gaps and voices |
| `pnpm exec playwright test sound-levels --project=laptop --workers=1` | Loudness of each sound, SC-003, no distortion |
| `pnpm exec playwright test tests/e2e/sound.spec.ts --workers=1` | The scenarios below marked A, at both sizes, with axe |
| `pnpm check:size` | Sound under 10 KB, and in no page's first load and no list of the universe's files |

## By hand and by ear

| # | Do | Expect | |
|---|---|---|---|
| 1 | Open the site and wait a minute | Silence, no audio output | A |
| 2 | Press Launch | A stamp at once, the whoosh up to the flash, then the chords | A, ear |
| 3 | Launch again and press Esc halfway | The whoosh fades at once | A |
| 4 | Land on a planet, close the card | Thump and chime, paper, paper | A, ear |
| 5 | Press the button, then `M`, on each screen and on an open card | Off, on | A |
| 6 | Mute, reload, press Launch | Silence, and the file isn't requested | A |
| 7 | New visit: press the mute button first | Never a sound | A |
| 8 | Scroll below the hero; open a plain page; hide the tab | It fades, and comes back with the screen | A |
| 9 | Mute in one tab, look at another | Muted too | A |
| 10 | Type in the terminal, hold a key, paste, close it | Clacks without a rattle; the hum ends | A, ear |
| 11 | Watch the black hole for two rounds, then open a page and come back | Zips, whoosh and crack in the first only, and once more after coming back | A |
| 12 | Fly into the trap; do it again and leave by autopilot | The rumble ends in "garbage-collected"; the second time it fades | A, ear |
| 13 | Reduced motion on, launch and turn to the sky | A short breath of air | A, ear |
| 14 | A phone: with music playing, then in silent mode | The music goes on; in silent mode the site is silent | hand |
| 15 | Ten minutes on speakers, headphones and a phone | Nothing annoys (SC-008) | ear |
| 16 | Muted, open `/system` and press `M` before anything else | The sound comes on | A |
| 17 | Plug headphones in and out while the chords play | They go on, on the new device, or with the next press | hand |
