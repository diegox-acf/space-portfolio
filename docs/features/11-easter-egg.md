# 11 · Easter egg: Planet 404

**Tier:** should · **Depends on:** 03, 04, 05 · **Milestone:** M6 Polish + launch

## Goal

**Planet Nine** ([D-086](../decisions.md)): the planet astronomers predict far beyond the Kuiper belt and have never found, literally "404, not found". A small, unlisted planet past the edge of the map that rewards explorers with a personal card, a secret terminal command and a collectible patch. The same planet is the site's 404 page: "lost in space".

## User stories

- As an explorer, I fly past the edge into the dark and find a planet that isn't on any list.
- As a finder, I learn things about Diego that aren't on his CV and get a patch to keep.
- As a terminal user, I discover hidden things with `ls -a`.
- As a visitor who mistyped a URL, I land on a lost little planet instead of a dull error.

## Behaviour

**Finding it**
- Planet 404 sits just beyond the soft boundary of the system (feature 03; past the Kuiper belt, where Planet Nine is predicted). Normally the boundary turns the ship back; flying straight at the **faint blinking light** at the edge for a few seconds lets the ship through ("leaving the heliopause…").
- Hints, never instructions: one probe's card mentions "an odd signal beyond the heliopause"; the light blinks a slow pattern (`4-0-4`).
- Not in the autopilot, not in the sitemap, not in plain `ls`.

**On the planet**
- A small, slightly wonky planet with a lost-looking little flag.
- Landing opens a **"Lost & found"** card:
  - **Not on the CV:** 4–6 off-CV facts (placeholders until Diego writes them).
  - **Collectible patch:** a "Planet 404 · Lost & Found" variant of the mission patch, downloadable as SVG/PNG. Once found, it also appears in the HUD (stored locally).
  - **Secret command** revealed: `whoami --really`.
- Landing does **not** change the URL to a listed route; the planet's only "address" is any page that doesn't exist (see below).

**Terminal**
- `ls -a /` also shows `.planet-404`; `cd .planet-404` flies there (if found once, the autopilot can too).
- `whoami --really` prints the off-CV facts, unlocked after finding the planet (before that it says "not yet… keep exploring").

**The site's 404 page**
- Any unknown URL shows Planet 404: in the universe, a short print-in and the planet with "404 · lost in space", buttons **Autopilot home** and **Plain view**; in plain view, a static poster illustration of the planet with the same text and links.
- Reaching it via a 404 does not count as "found" (the patch is only for explorers).

## Acceptance criteria

- [ ] The planet is reachable only by flying past the edge at the light; it appears in no menu, sitemap or plain `ls`.
- [ ] Landing shows the Lost & found card; the patch downloads; the HUD shows it afterwards.
- [ ] `ls -a`, `cd .planet-404` and `whoami --really` behave as described.
- [ ] Unknown URLs render the Planet 404 page with a 404 status in the static export, in both modes.
- [ ] Reduced motion and mobile versions work (on phones, holding a finger on the light for a few seconds lets you through, [D-074](../decisions.md)).

## Mobile

Same rules; the light is slightly larger.

## Reduced motion

The pass-through is a fade; the planet does not wobble.

## Out of scope

Multiple secrets, achievements system, global counters of finders.

## Open questions

| Question | Default |
|---|---|
| Off-CV facts | Placeholders until Diego writes them |
| Secret command name | `whoami --really` |
| The "faint blinking light": a planet doesn't blink (D-084). What marks it? | A faint dot that jumps between two places against the stars, like on the blink comparator that found Pluto, in the slow `4-0-4` rhythm. Ask Diego before building it |
