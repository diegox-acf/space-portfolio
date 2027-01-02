# Contract: Flying on a phone, and the line of keys

"Phone": the main pointer is a finger. Sizes are in [data-model.md](../data-model.md) › Tokens.

## The joystick

| # | Rule |
|---|---|
| FL1 | A press anywhere on the ring counts at once: the knob goes there. It follows that finger until it is lifted, also outside the ring, at most 42 px from the middle |
| FL2 | Within 14 % of the middle: nothing |
| FL3 | The ship turns to the knob's direction on the screen: up is away from the viewer. From above that is north, behind the ship it is straight ahead |
| FL4 | Thrust and top speed are the share it is pushed; while the ship is more than 1.4 rad off, 30 % thrust |
| FL5 | Lifted: the knob springs back (reduced motion: is back), the ship coasts |
| FL6 | Any touch of it ends the hint; only a push out of the dead zone ends an autopilot flight |
| FL7 | `aria-hidden`: a screen reader flies with Autopilot, which does all of it |

## Boost, Land, tap

| # | Rule |
|---|---|
| FL8 | Each finger counts for itself: knob and Boost, knob and Land at the same time |
| FL9 | Boost without the knob: straight ahead. It is orange while held |
| FL10 | Land shows within reach of a place, above Boost, with the place's name in a pill above it. At the edge it says "Warp", with the offer's name. Its accessible name has both words, as today |
| FL11 | During a fall Boost stays; Land and the joystick's effect don't |
| FL12 | A tap on the sky picks, a second one flies there. A longer touch, or one that moves, does nothing |
| FL13 | Landing, the menu, the terminal, a hidden tab, a turned phone, a cancelled touch: everything lets go, and a finger still down has to be lifted first |
| FL14 | Lost in space and the black hole's area: the same controls |

## First flight

| # | Rule |
|---|---|
| FL15 | Phone: the list stays closed. Hint: "Steer with the joystick, or tap Autopilot", until the first touch of a control, 8 s at most. Also announced |
| FL16 | Laptop: the list opens as before, without the hint |

## Places on the screen

Nothing overlaps from 320 × 568 upright and 568 × 320 sideways on: bar, joystick, Boost, Land with its pill, note, hint, warning, "leaving the heliopause…", the box of Lost in space. The menu may lie over the joystick. While the autopilot's list is open on a phone, the joystick, Boost and Land hide and let go.

## The line of keys (laptop)

| # | Rule |
|---|---|
| FL17 | Where there is a mouse: `W A S D` fly · `Shift` boost · `F` autopilot · `E` land · `C` camera · `M` sound · ✕ |
| FL18 | Bottom left, 13 px mono, keys `sun`, words `cream`, 2 px ink edge. No border, no background |
| FL19 | A key is `orange` while it is down; the arrows light W A S D, each its own |
| FL20 | ✕ (44 px, "Close the keyboard shortcuts") or the menu's switch closes it, and it stays closed. The focus goes back to the flight |
| FL21 | Hidden with a card, a landing, a take-off, a trip, the iris |
| FL22 | Its words are normal text for a screen reader |
| FL23 | Where it would meet the land prompt it wraps, and then stands above it. It takes no presses except on ✕ |
