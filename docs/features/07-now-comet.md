# 07 · /now comet

**Tier:** should · **Depends on:** 03, 04 · **Milestone:** M5 Living sky

## Goal

A comet passing through the solar system works as Diego's `/now` page: what he is learning or building right now, passing through on its way in ([D-086](../decisions.md)). When something ships, it becomes a mission: the site visibly grows over time.

It replaces the nebula of the first map: there is no nebula inside the real solar system ([D-084](../decisions.md)).

## User stories

- As a visitor, I fly to a comet falling toward the sun and see what Diego is working on now.
- As a returning visitor, I notice something from /now became a new mission.

## Behaviour

**The comet** (placeholder from feature 04, as drawn in [explorations/space-real-system-study.html](../explorations/space-real-system-study.html))
- A real-shaped orbit: a long ellipse (eccentricity about 0.97), falling toward the sun, perihelion about 1.4 years after the site's reference date.
- A nucleus, a green coma (`teal` outside, `paper` inside) and two tails pointing away from the sun: the dust tail (`sun`, bent behind the motion) and the ion tail (`teal`, straight). The tails grow as the comet nears the sun.
- Flat cut-paper shapes with **halftone** steps, not volumetric effects.

**The card (`/now`)**
- Kicker "Comet · now · updated [date]", title "Passing through" ([D-086](../decisions.md), replacing D-050's "The nursery").
- One entry per now item: title, learning or building, started date, a short note, a free-text progress line.

**Graduation**
- When a now item gets `graduatedTo: <project slug>`, it leaves `/now` and the project exists as a mission (content-driven, at build time).
- Could: a one-time "a new mission launched" moment for returning visitors who saw the item on /now before (stored locally).

## Acceptance criteria

- [ ] `/now` is a landable destination with its card and URL; plain view shows the same list with the date.
- [ ] The items follow the content; graduated items do not appear.
- [ ] The comet's tails always point away from the sun and stay within the frame budget.
- [ ] Reduced motion: the tails hold still; the comet keeps moving very slowly on its orbit.

## Mobile

Fewer tail steps on the low tier; the card is a bottom sheet.

## Reduced motion

The tails hold still; no flicker in the coma.

## Out of scope

Live data (GitHub activity, Spotify, etc.): content is edited by hand.

## Open questions

| Question | Default |
|---|---|
| How do the ~3 now items show in 3D? | Not as separate objects: the comet alone, the items on the card. Ask Diego before adding anything (D-084) |
| Graduation moment for returning visitors? | Could; cut first |
