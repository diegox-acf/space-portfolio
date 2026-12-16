# 09 · Real-time sky

**Tier:** should · **Depends on:** 02 · **Milestone:** M5 Living sky

## Goal

The Observatory shows the visitor's **real night sky** for their location and time, with Diego's skills drawn as constellations on top. Space nerds will check it; it should be right.

## User stories

- As a visitor, the stars above the Observatory match tonight's sky where I am.
- As a visitor, I drag to look around and recognise real constellations, plus Diego's skill constellations.
- As a visitor, I can share my exact location for more accuracy, or not.

## Behaviour

**Location**
- Default: a rough location guessed from the browser's **timezone** (a small timezone → city table). No permission prompt.
- Optional **"use my location"** button: the Geolocation API, used once in the browser; never sent anywhere or stored.
- A small caption: "Tonight's sky from [city]" with the button.

**Time**
- The current time. If the sun is up at the visitor's location, show **tonight's sky at 22:00 local** and say so in the caption ("the sun is up; showing tonight at 22:00").

**What is drawn**
- Stars from **our own** trimmed naked-eye star file (about magnitude ≤ 5), compiled from a free public catalogue ([D-030](../decisions.md)), sized by brightness, tinted slightly by colour index within the P1 palette (cream to sun-yellow).
- Moon (phase) and bright planets via **astronomy-engine**.
- Real constellations, drawn by us between the catalogue stars as faint ink lines (toggle).
- **Skill constellations** as an overlay: stack items as stars (core = bright giants, regular = main sequence, occasional = dwarfs), grouped by category, joined by orange lines with printed labels.

**Interaction**
- Drag (or swipe) to look around within limits; the hero black hole stays anchored in the composition.
- The terminal `date` command prints tonight's sky summary (moon phase, visible planets).

## Acceptance criteria

- [ ] Star positions match a reference planetarium (e.g. Stellarium) for 3 test locations and times within ~1°.
- [ ] No permission prompt unless the visitor presses "use my location"; no location data leaves the browser.
- [ ] Daytime case shows tonight at 22:00 with the caption.
- [ ] Star data < 60 KB compressed and loaded with the hero, within the hero budget (< 1 MB).
- [ ] Skill constellations come from the content layer.
- [ ] Reduced motion: no twinkle; dragging still works.

## Mobile

Swipe to look around; fewer faint stars on the low tier.

## Reduced motion

No twinkling or drifting.

## Out of scope

Telescope zoom, deep-sky objects, a real-time sky inside the solar system scene.

## Open questions

| Question | Default |
|---|---|
| Which free public catalogue do we compile our star file from? | The Yale Bright Star Catalogue, if its terms check out in the plan; constellation lines are ours ([D-030](../decisions.md)); credit the source in `colophon` |
| Timezone → city table: build our own small one or use a package? | Our own small table of major cities per IANA zone |
