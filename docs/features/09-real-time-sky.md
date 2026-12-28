# 09 · Real-time sky

**Tier:** should · **Depends on:** 02, 04, 05 · **Milestone:** M5 Living sky

## Goal

At the Observatory, a sign on the telescope leads to a screen of its own: the visitor's **real night sky** for their location and time, from edge to edge, with Diego's skills as constellations. Space nerds will check it; it should be right.

The landing page stays the black hole's: it keeps its made-up stars and only gains the way in ([D-138](../decisions.md)).

## User stories

- As a visitor, I find the way to tonight's sky at the observatory, and the way back.
- As a visitor, the stars match tonight's sky where I am.
- As a visitor, I look around in every direction, also up, and recognise real constellations, plus Diego's skill constellations.
- As a visitor, I can share my exact location for more accuracy, or not.
- As a visitor without 3D, I can read what is up tonight.

## Behaviour

**The way in** ([D-140](../decisions.md))
- A printed `cream` sign on a line to the telescope: "Tonight's sky / over [city] →" (D2).
- Pointed at or focused, the observatory lights up and the telescope's **tube grows and shrinks a little** (H1): 7 % larger at most, 1.6 s for one breath, from where it leaves the dome. It stays aimed at the black hole; the building doesn't move.
- Pressing the sign or the observatory **turns the visitor round** (T2, 1.3 s): the black hole and the name slide out on the left and the real sky comes in from the right, while the hill with the observatory stays where it is. The way back is the same turn reversed.
- Back: "Diegox" in the top bar, Esc, the observatory, or the browser's Back.

**The screen**
- Address `/sky`. Stars from edge to edge above the landing page's hill with its observatory, which stays beside the visitor while the sky turns behind it, and sinks out of the picture when they look up. No black hole, no name, no Launch.
- Top bar as in flight: patch and "Diegox", `>_` Terminal, plain view. Bottom strip on the hill (U1): caption, "use my location", four arrow buttons with a small **compass** between them (F1), and the switches Constellations and Skills.
- **Wide view** (V2): about 120° across on a laptop and 50° on a phone. Shapes stay true.

**Location**
- Default: a rough location guessed from the browser's **timezone** (a small timezone → city table). No permission prompt.
- Optional **"use my location"** button: the Geolocation API, used once in the browser; never sent anywhere or stored.
- A small caption: "Tonight's sky from [city]" with the button.

**Time**
- The current time. If the sun is up at the visitor's location, show **tonight's sky at 22:00 local** and say so in the caption ("the sun is up; showing tonight at 22:00").

**What is drawn** ([D-139](../decisions.md))
- Stars from **our own** star file down to magnitude 6, about 5,000 (N2), compiled from Wikidata, which is public domain ([D-141](../decisions.md)), sized by brightness, tinted slightly by colour index within the P1 palette (cream to sun-yellow).
- The Moon with its phase and the bright planets, from our own formulas ([D-142](../decisions.md)), at their true places and in poster size (P2).
- Real constellations, drawn by us between the catalogue stars as faint lines (toggle). Their names show while the visitor looks around, and rest when they stop (L3).
- **Skill constellations** as an overlay, off at first: stack items as stars (core = bright giants, regular = main sequence, occasional = dwarfs), grouped by category, joined by orange lines with printed labels, spread all round the visitor (K2). The two switches turn each other off, so real and skill lines never mix.

**Looking around**
- Drag or swipe in every direction: all the way round (R1) and up to the top of the sky. Also with the arrow buttons and the arrow keys.

**Everywhere else**
- `/sky` is also a plain page: what is up tonight as text, and Diego's skills by category.
- A shared link to `/sky` shows the plain page first, then prints the sky over it, as for destinations ([D-096](../decisions.md)).
- In the terminal: `date` and `cat sky` print tonight's sky summary (moon phase, visible planets), and `open sky` goes there. In flight, the autopilot lists it.
- The star data, the astronomy code and the screen's own code load only for the sky.

## Acceptance criteria

- [ ] Star positions match a reference planetarium (e.g. Stellarium) for 3 test locations and times within ~1°.
- [ ] No permission prompt unless the visitor presses "use my location"; no location data leaves the browser.
- [ ] Daytime case shows tonight at 22:00 with the caption.
- [ ] Star data < 60 KB compressed; nothing of the sky is downloaded before the visitor heads for it.
- [ ] The landing page looks and loads as before, apart from the way in.
- [ ] Every direction can be reached by drag, swipe, buttons and keyboard.
- [ ] Skill constellations come from the content layer.
- [ ] `/sky` says what is up tonight without 3D.
- [ ] Reduced motion: no twinkle, no turn, no breathing telescope; dragging still works.

## Mobile

The sign sits left of the telescope. Swipe to look around; two skill groups in view at first; fewer faint stars on the low tier.

## Reduced motion

No twinkling or drifting. The turn becomes a 250 ms crossfade, and the observatory only lights up.

## Out of scope

Telescope zoom, deep-sky objects, choosing another place or time, a real-time sky inside the solar system scene.

## Open questions

| Question | Default |
|---|---|
| Which free public catalogue do we compile our star file from? | Wikidata's star data (public domain, CC0), used in both studies and checked against NASA's positions for the Moon and planets. The Yale catalogue's terms are unclear. Settled in the plan ([D-030](../decisions.md)); constellation lines are ours; credit the source in `colophon` |
| Timezone → city table: build our own small one or use a package? | Our own small table of major cities per IANA zone |
