# 07 · /now comet

**Tier:** should · **Depends on:** 03, 04 · **Milestone:** M5 Living sky

> **Built and merged (PR #10).**

## Goal

A comet passing through the solar system works as Diego's `/now` page: what he is learning or building right now, passing through on its way in ([D-086](../decisions.md)). When something ships, it becomes a mission: the site visibly grows over time.

It replaces the nebula of the first map: there is no nebula inside the real solar system ([D-084](../decisions.md)).

## User stories

- As a visitor, I fly to a comet falling toward the sun and see what Diego is working on now.
- As a returning visitor, I notice something from /now became a new mission.

## Behaviour

**The comet** (path from [space-real-system-study.html](../explorations/space-real-system-study.html); look, movement and view picked in [space-comet-study.html](../explorations/space-comet-study.html), [D-123](../decisions.md) and [D-125](../decisions.md))
- A real-shaped orbit: a long ellipse (eccentricity about 0.97), falling toward the sun, perihelion about 1.4 years after the site's reference date.
- **The hero's asteroid** ([D-055](../decisions.md)): the same rough `cream` rock with a thick ink outline, and the same trail of three tapered bands, `orange` with an ink edge, `sun` and `cream` (A1). No coma, no volumetric effects.
- The trail points away from the sun, also when the comet flies out again, and grows as it nears the sun.
- The bands' tips slowly stretch and shrink, and about every ten seconds a soft bulge travels down the trail (M2). The rock tumbles slowly.
- Landed, it is seen from ahead and a little above, and the whole comet always fits in the free part of the screen (F2). Whatever would stand in front of it, down to the belt's rocks, steps aside until it has passed ([D-127](../decisions.md), [D-129](../decisions.md)).
- It flies alone: the items are on the card (I0). Its name stays above the head (N0), with an ink edge strong enough to read over the trail.

**The card (`/now`)**
- Kicker "Comet · now · updated [date]", title "Passing through" ([D-086](../decisions.md), replacing D-050's "The nursery").
- One entry per now item: title, learning or building, started date, a short note, a free-text progress line.

**Graduation**
- When a now item gets `graduatedTo: <project slug>`, it leaves `/now` and the project exists as a mission (content-driven, at build time).
- The mission's card, page and terminal text carry a stamp: "From /now [month]", the month the item started there ([D-124](../decisions.md)).
- A returning visitor who saw the item on `/now` gets one message in flight: "New mission: [title] was on /now last time you were here." The site remembers on the device which items were seen (`sp:now`), and nothing is sent.

## Acceptance criteria

- [x] `/now` is a landable destination with its card and URL; plain view shows the same list with the date.
- [x] The items follow the content; graduated items do not appear.
- [x] A graduated item's mission carries the stamp, and a visitor who saw the item gets the message once.
- [x] The comet's trail always points away from the sun and stays within the frame budget.
- [x] Landed, the whole comet is visible on a laptop and on a phone, at any point of its path.
- [x] Reduced motion: the trail and the rock hold still; the comet keeps moving very slowly on its orbit.

## Mobile

The comet looks the same on every tier; the card is a bottom sheet.

## Reduced motion

The trail and the rock hold still, without puffs.

## Out of scope

Live data (GitHub activity, Spotify, etc.): content is edited by hand.

## Open questions

None. The two that were here are settled: the comet flies alone ([D-123](../decisions.md)), and returning visitors get the message ([D-124](../decisions.md)).
