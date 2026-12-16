# 06 · /dev/null

**Tier:** should · **Depends on:** 02 (black hole + eating effect), 03, 04 · **Milestone:** M4 Dev toys

## Goal

The black hole as a destination: the Unix bin where discarded data disappears. It holds Diego's abandoned projects with the lessons they taught, lets visitors feed it text, and traps careless pilots.

## User stories

- As a visitor, I land at `/dev/null` and read about projects Diego abandoned and what he learned.
- As a visitor, I type something into "feed the void" and watch the black hole eat it.
- As a player, I fly too close and get "garbage-collected" back to the sun.
- As a developer, `echo "something" > /dev/null` in the terminal does the same as feeding the void.

## Behaviour

**The destination**
- The same black hole model as the hero, at destination scale, at the outer system.
- A constant stream of **void feed lines** (abandoned project names, commit messages like `wip`, `final_final_v2`, `fix: actually fix it`) spirals into the disk, using the hero's spaghettification effect.

**The card (`/dev/null`)**
- Title `/dev/null`, kicker "where projects go to rest".
- **Graveyard:** 2–3 entries, each with name, years, why it was abandoned, 1–3 lessons, and its "last commit".
- **Feed the void** input (below).

**Feed the void**
- A single text input ("type anything; the void will take it"). On Enter, the text leaves the input, appears beside the black hole and is eaten letter by letter.
- Also placed in the hero as a small input (feature 02's open question).
- **Privacy:** the text never leaves the browser, is not stored, and the input says so ("nothing is sent anywhere").
- Length limit ~60 characters; rate limit so holding Enter does not flood the scene.

**Gravity trap**
- A visible ring marks the danger zone around the black hole.
- Flying the ship manually inside the ring starts a pull; if the ship crosses the event horizon: **S2 iris** closes on the black hole → message "garbage-collected" → respawn at the sun with a short toast ("You were freed from memory. Try the autopilot.").
- The autopilot never gets trapped: its path stays outside the ring and lands in a stable orbit.

**Terminal:** `echo "…" > /dev/null` triggers the same eating effect (in the universe) and prints `[ok] 0 bytes kept`.

## Acceptance criteria

- [ ] `/dev/null` is a landable destination with its card and URL; plain view shows the graveyard and the feed input.
- [ ] Feed the void eats the typed text with the spaghettification effect; no network request is made (verified in tests).
- [ ] Crossing the event horizon by manual flight triggers S2, the message and the respawn; the autopilot never triggers it.
- [ ] The terminal `echo … > /dev/null` works in the universe and in plain view (plain view shows a small CSS version of the effect or just the message).
- [ ] Reduced motion: no spiral; text fades out; S2 → 250 ms fade.

## Mobile

The feed input sits in the bottom sheet; the effect plays above it. The trap works the same with the joystick.

## Reduced motion

Void lines are static text around the disk; eaten text fades; the trap fades to the sun.

## Out of scope

Saving or sharing fed text; leaderboards; a "what others fed" feed (would need a backend and moderation).

## Open questions

| Question | Default |
|---|---|
| Hero feed input visible by default, or behind a small "feed the void" link? | Small link that expands into the input |
