# 06 · /dev/null

**Tier:** should · **Depends on:** 02 (black hole + eating effect), 03, 04 · **Milestone:** M4 Dev toys

> **Built and merged (PR #9).**

## Goal

The black hole as a destination: the Unix bin where discarded data disappears. It holds Diego's abandoned projects with the lessons they taught, lets visitors feed it text, and traps careless pilots.

## User stories

- As a visitor, I land at `/dev/null` and read about projects Diego abandoned and what he learned.
- As a visitor, I type something into "feed the void" and watch the black hole eat it.
- As a player, I fly too close and get "garbage-collected" back to Earth.
- As a developer, `echo "something" > /dev/null` in the terminal does the same as feeding the void.

## Behaviour

**The destination**
- The same black hole model as the hero (design E, [D-053](../decisions.md)), at destination scale, far beyond the solar system ([D-086](../decisions.md)).
- **The trip** is a second, shorter launch warp, 2 s, in both directions (W1, [D-116](../decisions.md)). The autopilot takes it; by hand it is offered at the edge of the solar system.
- A constant stream of **void feed lines** (abandoned project names, commit messages like `wip`, `final_final_v2`, `fix: actually fix it`) drifts in level and readable, and breaks up letter by letter at the disk's edge with the hero's spaghettification effect (V2, [D-116](../decisions.md)).

**The card (`/dev/null`)**
- Kicker `/dev/null`, title "Things that fell in" ([D-050](../decisions.md)).
- **Graveyard:** 2–3 entries, each with name, years, why it was abandoned, 1–3 lessons, and its "last commit".
- **Feed the void** input (below).

**Feed the void**
- A single text input ("type anything; the void will take it"). On Enter, the text leaves the input, appears beside the black hole and is slurped in like a noodle, from its front end (E2, [D-116](../decisions.md)).
- Not in the hero ([D-050](../decisions.md)); the terminal has `echo "…" > /dev/null`.
- **Privacy:** the text never leaves the browser, is not stored, and the input says so ("nothing is sent anywhere · 60 characters at most").
- Length limit 60 characters: the note says it, and a message says when the rest was left out; rate limit so holding Enter does not flood the scene.

**Gravity trap**
- Nothing marks the danger zone. It begins before the disk; the land prompt shows farther out ([D-117](../decisions.md)).
- Flying the ship manually into it starts a pull, and a warning says how to get out: a new press of Boost, from anywhere ([D-175](../decisions.md), feature 13), or the autopilot. Steering doesn't help. A fall takes 3 to 5 s. The ship stretches like the letters; at the event horizon the **S2 iris** closes on the black hole → message "garbage-collected" → respawn beside Earth with a short toast ("You were freed from memory. Try the autopilot.").
- The autopilot never gets trapped: its path stays outside the danger zone and lands in a stable orbit.

**Terminal:** `echo "…" > /dev/null` draws a small black hole in characters on the amber screen, which eats the text, and prints `[ok] 0 bytes kept` (C2, [D-118](../decisions.md)).

## Acceptance criteria

- [x] `/dev/null` is a landable destination with its card and URL; plain view shows the graveyard and the feed input.
- [x] Feed the void eats the typed text with the spaghettification effect; no network request is made (verified in tests).
- [x] Crossing the event horizon by manual flight triggers S2, the message and the respawn beside Earth; the autopilot never triggers it, and frees a ship that is being pulled.
- [x] The terminal `echo … > /dev/null` works in the universe and in plain view, with its effect on the terminal's screen.
- [x] On the plain page, a small hole at the end of the field swallows the text (P2, [D-116](../decisions.md)).
- [x] Reduced motion: no spiral; text fades out; S2 → 250 ms fade.

## Mobile

The feed input sits in the bottom sheet; the keyboard closes after each text and the effect plays above the sheet (K1, [D-116](../decisions.md)). The trap works the same with the joystick ([D-173](../decisions.md)).

## Reduced motion

Void lines are static text around the disk; eaten text fades; the ship doesn't stretch; the trap fades to Earth.

## Out of scope

Saving or sharing fed text; leaderboards; a "what others fed" feed (would need a backend and moderation).

## Open questions

| Question | Default |
|---|---|
