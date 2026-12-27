# 07 · /now comet

**Tier:** should · **Depends on:** 03, 04 · **Milestone:** M5 Living sky

## Goal

A comet passing through the solar system works as Diego's `/now` page: what he is learning or building right now, passing through on its way in ([D-086](../decisions.md)). When something ships, it becomes a mission: the site visibly grows over time.

It replaces the nebula of the first map: there is no nebula inside the real solar system ([D-084](../decisions.md)).

## User stories

- As a visitor, I fly to a comet falling toward the sun and see what Diego is working on now.
- As a returning visitor, I notice something from /now became a new mission.

## Behaviour

**The comet** (path and colours from [space-real-system-study.html](../explorations/space-real-system-study.html); look, movement and view picked in [space-comet-study.html](../explorations/space-comet-study.html), [D-123](../decisions.md))
- A real-shaped orbit: a long ellipse (eccentricity about 0.97), falling toward the sun, perihelion about 1.4 years after the site's reference date.
- A nucleus, a green coma (`teal` outside, `paper` inside) and two tails pointing away from the sun: the dust tail (`sun`, bent behind the motion) and the ion tail (`teal`, straight). The tails grow as the comet nears the sun.
- The tails are **fine printed lines** that fan out, get thinner and break up toward the tip (T3). The coma is two flat discs (H0). No volumetric effects.
- The breaks in the lines drift away from the head, and about every ten seconds a denser puff travels down the tails (M2).
- Landed, it is seen from ahead and a little above, and the whole comet always fits in the free part of the screen (F2).
- It flies alone: the items are on the card (I0). Its name stays above the head (N0), with an ink edge strong enough to read over the tails.

**The card (`/now`)**
- Kicker "Comet · now · updated [date]", title "Passing through" ([D-086](../decisions.md), replacing D-050's "The nursery").
- One entry per now item: title, learning or building, started date, a short note, a free-text progress line.

**Graduation**
- When a now item gets `graduatedTo: <project slug>`, it leaves `/now` and the project exists as a mission (content-driven, at build time).
- The mission's card, page and terminal text carry a stamp: "From /now [month]", the month the item started there ([D-124](../decisions.md)).
- A returning visitor who saw the item on `/now` gets one message in flight: "New mission: [title] was on /now last time you were here." The site remembers on the device which items were seen (`sp:now`), and nothing is sent.

## Acceptance criteria

- [ ] `/now` is a landable destination with its card and URL; plain view shows the same list with the date.
- [ ] The items follow the content; graduated items do not appear.
- [ ] A graduated item's mission carries the stamp, and a visitor who saw the item gets the message once.
- [ ] The comet's tails always point away from the sun and stay within the frame budget.
- [ ] Landed, the whole comet is visible on a laptop and on a phone, at any point of its path.
- [ ] Reduced motion: the tails hold still; the comet keeps moving very slowly on its orbit.

## Mobile

Fewer tail lines on the low tier; the card is a bottom sheet.

## Reduced motion

The tails hold still, without puffs; no flicker in the coma.

## Out of scope

Live data (GitHub activity, Spotify, etc.): content is edited by hand.

## Open questions

None. The two that were here are settled: the comet flies alone ([D-123](../decisions.md)), and returning visitors get the message ([D-124](../decisions.md)).
