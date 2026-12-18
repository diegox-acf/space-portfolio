# 07 · /now nebula

**Tier:** should · **Depends on:** 03, 04 · **Milestone:** M5 Living sky

## Goal

A nebula that works as Diego's `/now` page: a star nursery holding ~3 protostars, the things he is learning or building right now. When one ships, it becomes a planet: the site visibly grows over time.

## User stories

- As a visitor, I fly into a colourful nebula and see what Diego is working on now.
- As a returning visitor, I notice a protostar became a new planet.

## Behaviour

**The nebula**
- Layered **cut-paper shapes** at a few depths with **halftone dots**, in orange, red and teal (P1). Built in code (flat shapes + a halftone shader), not volumetric clouds.
- Flying into it: a coloured halftone haze washes over the screen, then clears.
- ~3 **protostars**: glowing cores (sun-yellow with an ink outline), each with a small orbiting disk of dust, labelled on hover like planets.

**The card (`/now`)**
- Kicker "/now · updated [date]", title "The nursery" ([D-050](../decisions.md)).
- One entry per protostar: title, learning or building, started date, a short note, a free-text progress line.

**Graduation**
- When a now item gets `graduatedTo: <project slug>`, its protostar disappears from the nebula and the project exists as a planet (content-driven, at build time).
- Could: a one-time "a new planet was born" animation for returning visitors who saw the protostar before (stored locally).

## Acceptance criteria

- [ ] `/now` is a landable destination with its card and URL; plain view shows the same list with the date.
- [ ] The number of protostars follows the content; graduated items do not appear.
- [ ] The haze effect is short (< 1 s), never flashes, and stays within the frame budget.
- [ ] Reduced motion: no haze, static nebula layers.

## Mobile

Fewer nebula layers on the low tier; the card is a bottom sheet.

## Reduced motion

Static layers; protostars without pulsing.

## Out of scope

Live data (GitHub activity, Spotify, etc.): content is edited by hand.

## Open questions

| Question | Default |
|---|---|
| Graduation animation for returning visitors? | Could; cut first |
