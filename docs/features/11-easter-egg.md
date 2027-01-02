# 11 · Easter egg: Planet 404

**Tier:** should · **Depends on:** 03, 04, 05 · **Milestone:** M6 Polish + launch

## Goal

**Planet Nine** ([D-086](../decisions.md)): the planet astronomers predict far beyond the Kuiper belt and have never found, literally "404, not found". A big, dark, unlisted planet past the edge of the map that rewards explorers with a personal card, a secret terminal command and a collectible patch. The same planet is the site's 404 page: "lost in space".

## User stories

- As an explorer, I fly past the edge into the dark and find a planet that isn't on any list.
- As a finder, I learn things about Diego that aren't on his CV and get a patch to keep.
- As a terminal user, I discover hidden things with `ls -a`.
- As a visitor who mistyped a URL, I land on a lost little planet instead of a dull error.

## Behaviour

**Finding it**
- Planet 404 is a long flight beyond the soft boundary of the system (feature 03; past the Kuiper belt, in the direction where Planet Nine is predicted, [D-153](../decisions.md), [D-159](../decisions.md)): about 8 seconds through the dark, after the lamp. Normally the boundary turns the ship back; flying straight at a **small orange lamp** at the edge for three seconds, from inside and under power, lets the ship through: the stars stretch, "leaving the heliopause…" ([D-151](../decisions.md), [D-154](../decisions.md)). A course within 20° counts, and the ship is turned gently toward the lamp ([D-176](../decisions.md), [D-182](../decisions.md), feature 13).
- Hints, never instructions: one probe's card mentions "an odd signal beyond the heliopause"; the lamp blinks a slow pattern (`4-0-4`).
- Not in the autopilot until it is found; never on the map page, in the sitemap or in plain `ls` ([D-155](../decisions.md)).

**On the planet**
- A big, round, dark ice world with a lost-looking flag. The lamp on the flag is what blinks ([D-151](../decisions.md)).
- Landing opens a **"Lost & found"** card:
  - **Not on the CV:** 4–6 off-CV facts (placeholders until Diego writes them).
  - **Collectible patch:** a "Planet 404 · Lost & Found" variant of the mission patch, "4 0 4" with the planet as the zero, downloadable as SVG/PNG. Once found, it replaces the mission patch in the corner of the flight and the sky (stored locally).
  - **Secret command** revealed: `whoami --really`.
- Landing does **not** change the URL: it stays `/system`. The planet's only "address" is any page that doesn't exist (see below).

**Terminal**
- `ls -a /` also shows `.planet-404`; `open .planet-404` flies there (if found once, the autopilot can too).
- `cat .planet-404` prints the card's text on every page and counts as finding the planet, so the facts don't exist only in 3D ([D-152](../decisions.md)).
- `whoami --really` prints the off-CV facts, unlocked after finding the planet (before that it says "not yet… keep exploring").

**The site's 404 page**
- Any unknown URL shows Planet 404: in the universe, a short print-in and the planet with "404 · lost in space", buttons **Autopilot home** and **Plain view**; in plain view, a static poster of the planet, large and cut off by the page, with the same text and links ([D-151](../decisions.md)).
- In the universe that is free flight beside the planet, without a landing. **Autopilot home** flies back beside Earth, and `/system` replaces the wrong address ([D-156](../decisions.md)).
- Reaching it via a 404 does not count as "found" (the patch is only for explorers).

## Acceptance criteria

- [x] By flight the planet is reachable only past the edge at the lamp, and in the terminal by its hidden name; until it is found it appears in no menu, and never in the sitemap or plain `ls`.
- [x] Landing shows the Lost & found card; the patch downloads; the flight and the sky show it in the corner afterwards.
- [x] `ls -a`, `cat .planet-404`, `open .planet-404` and `whoami --really` behave as described.
- [x] Unknown URLs render the Planet 404 page with a 404 status in the static export, in both modes.
- [x] Reduced motion and mobile versions work (on phones, holding a finger on the lamp for three seconds lets you through, [D-074](../decisions.md); from feature 13 on, steering at it with the joystick, [D-173](../decisions.md)).

## Mobile

Same rules; the lamp is slightly larger.

## Reduced motion

The pass-through is a fade; the lamp stays lit, inside a thin dotted ring.

## Out of scope

Multiple secrets, achievements system, global counters of finders.

## Open questions

| Question | Default |
|---|---|
| Off-CV facts | Placeholders until Diego writes them |
| Secret command name | `whoami --really` |
