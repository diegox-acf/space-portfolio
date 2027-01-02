# 02 · Loading + Observatory hero

**Tier:** must · **Depends on:** 01 · **Milestone:** M2 First impression

## Goal

The first impression: a loading screen with the mission patch, then the Observatory hero where a black hole eats the name **DIEGO✦** and an asteroid brings it back ([D-055](../decisions.md)). This is also the first 3D scene, so it proves the style pipeline (toon shading, ink outlines, grain).

## User stories

- As a first-time visitor, I see the name and tagline instantly, then a short, honest loading screen.
- As a visitor, I watch the black hole eat the name and an asteroid bring it back, and I can still read the name most of the time.
- As a curious visitor, moving my pointer (or tilting my phone) makes the scene shift in depth, and moving near the black hole speeds up its pull.
- As a visitor, I can launch, open the terminal or switch to plain view from the hero.
- As a visitor, I can switch between plain view and the universe at any time, and the site remembers my choice.
- As a visitor whose browser can't keep the 3D running, I still get all the content.

## Behaviour

**Capability check (before loading 3D)**
- WebGL2 available, device tier (see [design/world-3d.md](../design/world-3d.md)), `prefers-reduced-motion`, `pointer: coarse`, Save-Data. No WebGL → stay in plain view, no loading screen.
- The visitor's remembered choice of plain view is respected.
- Save-Data or a slow connection keeps the site plain and offers the universe, unless the visitor chose the universe before; then it starts one device tier lower ([D-059](../decisions.md)).

**Loading screen**
- The HTML wordmark, full name and tagline stay visible; the loading screen sits around them, it does not replace them.
- Centre: the **mission patch** inside a **12-segment ring**. Segments light up with real progress of the hero assets (code chunks, star data).
- **T-minus countdown** (T–03 → T–00) tied to progress. At T–00 the patch "stamps" (print physics) and the loading screen fades out; only then does the hero fade in ([D-072](../decisions.md)). The two never overlap.
- Takes as long as loading takes; no artificial delay. After ~8 s, a "continue in plain view" link appears. It lasts this visit only; the small "plain view" link is the remembered pick ([D-058](../decisions.md)).

**The Observatory scene**
- A dark hill with a small observatory dome and telescope, in the silhouette style ([D-055](../decisions.md)): hill and observatory are one `hill`-coloured shape whose upper edge the black hole lights with a thin `orange` rim, the observatory has an `orangeInk` door and `sun` windows, and the `sun` telescope, a refractor with a wider dew shield, `orangeInk` rings and an eyepiece ([D-068](../decisions.md)), points at the black hole. Beside it stand a radio mast with a `red` light and a radio dish aimed at the black hole; the building itself stays as it is ([D-063](../decisions.md)). A navy-to-horizon sky gradient, made-up stars (the real sky has its own screen, [D-138](../decisions.md)), and the **black hole** high in the frame, design E ([D-053](../decisions.md)): a wide, almost edge-on banded disk in sun/orange/red, its far half bent up over the hole as a thin hump, one shape with the disk so the bands run into it without a seam ([D-064](../decisions.md)), and its underside as a smaller arc below, around a void shadow with a thin sun photon ring. The disk is tilted so the hill sees it from just above, so the hump is always on top.
- Built in code, poster style (see [design/world-3d.md](../design/world-3d.md)).
- The sky: made-up stars, two constellations and three small planets ([D-071](../decisions.md)). They stay: the visitor's real sky is a screen of its own, and feature 09 adds the sign at the telescope that leads there ([D-138](../decisions.md), [D-140](../decisions.md)). The black hole's disk reaches 4.2 times the hole's radius ([D-069](../decisions.md)).

**The name loop (≈12 s, repeats)**

| Time | What happens |
|---|---|
| 0–5 s | Name fully readable. The black hole idles; the disk turns slowly. |
| 5–8.5 s | **Spaghettification:** the ✦ is pulled first, then the letters nearest the hole. Each becomes a thin ribbon along its path (stretched, thinned, shrinking), steps cream → sun → orange → red, and spirals into the disk, vanishing at the event horizon. Riso misregistration on the letter at the moment of the tug. |
| 8.5–9.5 s | Name gone; the disk flares briefly. |
| 9.5–12 s | **Asteroid return** ([D-055](../decisions.md)): a small toon-shaded cream rock with an ink outline and a comet trail (orange with an ink edge, sun, cream) flies in from the upper left on a straight line in about 0.6 s and cracks open where the name sits. A cream ring and shards fly out, and the letters pop back from the middle outward. The name is whole again at about 10.8 s. |

- Readable time ≥ 1/3 of the loop (here about 6 s of 12 s).
- **Pointer near the black hole** speeds up the pull (time scale up to ~1.6×).
- The eaten letters are drawn in the canvas over the **real HTML text**, which stays in the DOM for search engines and screen readers (visually hidden only while the canvas copy is showing).

**Parallax X1 (hero depth)**
- The scene is organised as 6 depth layers: sky, far stars, near stars, black hole, name, hill. Pointer position moves them by depth (factors and limits in [design/motion.md](../design/motion.md)); in 3D this is a small camera nudge with `gsap.quickTo`.
- Phones: device tilt drives the same nudge. iOS asks permission at the first tap (together with sound).

**Hero UI (DOM over the canvas)**
- Full name line (`h1`, small caps above the wordmark), wordmark DIEGO✦ (accessible name "Diegox"), tagline ([D-050](../decisions.md)).
- **The tagline turns** ([D-065](../decisions.md)): the lead "Software developer" stays, and the phrase on its own line under it ([D-067](../decisions.md)) is typed: each phrase stays whole for 3 s, then is erased and the next one typed in, with a `sun` block cursor ([D-070](../decisions.md)). Screen readers hear the lead and every phrase once; the board is hidden from them. Plain view shows the still line (the lead and the first phrase) in the hero, and the About section lists the lead and every phrase ([D-066](../decisions.md)).
- **▶ Launch** (with the circling ✦ on hover, as every button), **>_ Terminal**, small **plain view** link. Until features 03 and 05 exist, Launch scrolls down to the Projects section below the hero ([D-057](../decisions.md)) and Terminal leads to the map page with S3, without changing the remembered choice ([D-056](../decisions.md)). Feature 13 moves Terminal and plain view into the menu ([D-171](../decisions.md)).
- **Continue flight** for returning visitors (feature 03 provides the target).
- Drag to nudge the view (limited range). Looking around for real is what `/sky` is for ([D-138](../decisions.md)).
- **The hero is the home page's first screen** ([D-057](../decisions.md)): scrolling down shows the same plain sections as plain view, and the footer, visible to everyone. The scene pauses once it is scrolled away. Feature 13 takes them out of the 3D view: there the hero is the whole page ([D-172](../decisions.md)).

**Switching between plain view and the universe**
- From the universe: the **plain view** link. From plain pages: **Enter the universe** in the header. Both play the **S3 poster swap**.
- The choice is remembered (`sp:view`). A visitor who chose plain view never downloads the universe until they switch back.
- Until feature 04 exists, entering from any page opens the hero. After that, it opens the matching destination.

**When the 3D fails**
- If the universe crashes or the browser drops the WebGL context, the visitor sees the plain page for the same URL with a short notice and a "try again" button.
- A failure does not change the remembered choice.

## Acceptance criteria

- [ ] The name and tagline paint before any 3D code loads; the loading screen never hides them.
- [ ] At T–00 the loading screen has gone before the hero fades in; nothing of one shows over the other ([D-072](../decisions.md)).
- [ ] Progress ring and countdown reflect real loading progress; no minimum display time.
- [ ] Hero download (JS + data for this scene) < 1 MB compressed.
- [ ] The name loop runs as timed above; the name is readable ≥ 1/3 of the loop; the ✦ is pulled first, and the asteroid return pops the letters out from the middle ([D-055](../decisions.md)).
- [ ] Moving the pointer close to the black hole visibly speeds the pull; moving away returns to normal.
- [ ] Parallax moves the layers by depth within the limits; it stops when the pointer leaves the window.
- [ ] 60 fps on a typical laptop, 30+ fps on a mid-range phone, with the device tier applied.
- [ ] Screen readers announce the full name, the tagline and the three actions; the canvas is hidden from assistive tech.
- [ ] The tagline's phrase is erased and the next one typed after 3 s whole, on its own line under "Software developer" ([D-070](../decisions.md)); it stays on the first phrase with reduced motion and in plain view; screen readers hear every phrase once and never a flip ([D-065](../decisions.md)). The About section shows every phrase, also with JavaScript off ([D-066](../decisions.md)), and the swap from the still line to the board moves nothing.
- [ ] Launch, Terminal and plain view are reachable by keyboard in that order; from feature 13 on, the last two in the menu ([D-171](../decisions.md)).
- [ ] Switching works both ways with S3, the choice survives a reload, and the change is announced to screen readers.
- [ ] With plain view remembered, no universe code is downloaded (checked in a test).
- [ ] A crash or a lost WebGL context (forced in a test) shows the plain page, the notice and "try again"; the URL stays the same.
- [ ] No console errors; the canvas and listeners are cleaned up when leaving the hero.

## Mobile

Wordmark scales to the screen width; the black hole sits above the name. The typed tagline stays one line; its letters shrink to fit the width. Tilt parallax after permission; without permission, a gentle idle drift. Buttons full width at the bottom (thumb zone).

## Reduced motion

No loop and no parallax: the name stays still with a slow glow on the ✦; the tagline shows its first phrase, still, with no cursor; the black hole disk turns very slowly or is static. Loading shows the ring filling without the stamp. S3 becomes a 250 ms fade.

## Out of scope

The real-time sky and constellations (09), the warp and the solar system (03), feed the void (06), sound (10), the ship cursor (08).

## Open questions

| Question | Default |
|---|---|
| Letters in 3D: SDF text (drei `Text`) per glyph, or a canvas texture per letter? | **Neither: a 2D canvas over the HTML name, in the page font, as in the study** ([D-060](../decisions.md)) |
| Bent-light (lensing) effect: shader distortion or drawn ring? | **Drawn: black hole E's hump and arc on all tiers; no screen-space distortion in feature 02** ([D-053](../decisions.md), [D-060](../decisions.md)) |
| Does the hero show a small "feed the void" input? | **No** ([D-050](../decisions.md)) |
