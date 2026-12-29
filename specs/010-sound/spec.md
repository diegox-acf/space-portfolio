# Feature Specification: Sound

**Feature Branch**: `010-sound`

**Created**: 2026-12-29

**Status**: Approved by Diego on 2026-12-29, with the plan

**Input**: User description: "Feature 10, sound (docs/features/10-sound.md), with D-030 (made by us, in code) and what features 02 to 09 already built. Tests are required."

**Source**: [docs/features/10-sound.md](../../docs/features/10-sound.md). If this spec disagrees with `docs/`, the doc is right. How it sounds and where the mute button sits come from [space-sound-study.html](../../docs/explorations/space-sound-study.html).

## What already exists

| Part | Today | Left for this feature |
|---|---|---|
| Moments | Launch, landing, cards, terminal, black hole, asteroid and gravity trap, all silent | A sound for each |
| New since the feature file was written | The shorter trips to `/dev/null` and home, feeding the void, the turn to tonight's sky | A sound for each, from the same set |
| Controls | The bar in flight and in the sky; the hero's buttons; Settings in flight, with a mouse | A mute button on all three screens |

## Clarifications

### Session 2026-12-29

Diego's picks from [space-sound-study.html](../../docs/explorations/space-sound-study.html), where each can be heard ([D-146](../../docs/decisions.md), [D-147](../../docs/decisions.md)).

- Q: What plays in the background? → A: **A2**, four slow chords.
- Q: What do the effects sound like? → A: **E1**, paper and stamps.
- Q: Does pointing at a button make a sound? → A: **H0**, no.
- Q: What does the mute button look like, and where is it? → A: **B1**, round, at the top right.

Suggested by Claude, approved by Diego with the plan ([D-147](../../docs/decisions.md), [D-149](../../docs/decisions.md)):

- Q: Do plain pages have sound? → No, also when the terminal opens there.
- Q: How often do the letters sound? → One round per arrival at the landing page.
- Q: Where does `M` work? → In flight, on an open card and in the sky, like the other single keys.
- Q: And below the landing page's first screen? → Silent: the mute button is out of sight there.
- Q: And in the terminal, which covers the button? → A `mute` command.

From `/speckit-analyze`, agreed by Diego ([D-150](../../docs/decisions.md)):

- Q: May a key start the sound? → Only `M` and `mute`, when they turn it on.
- Q: What if a card covers the bar in a very small window? → The sound stays on; the button is back when the card closes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Hear the trip, and mute it (Priority: P1)

A visitor presses Launch and hears it: a stamp, then a rising whoosh up to the flash. In flight a quiet background plays, landing ends in a thump and a chime, and cards slide like paper. A mute button is always in sight, and the site remembers what they chose.

**Why this priority**: this is the feature. Sound without an obvious way to stop it can't ship, so both belong together.

**Independent Test**: open the site and listen before and after the first press; launch, land, open and close a card; mute on each screen, reload, and come back.

**Acceptance Scenarios**:

1. **Given** a visitor who has pressed nothing yet, **When** the landing page plays, **Then** the site is silent and has created no audio output.
2. **Given** the sound isn't muted, **When** they press Launch, **Then** that same press is already heard, and the whoosh rises with the stars and ends with the flash. If they skip the launch, it fades at once.
3. **Given** the ship flies, **When** nothing happens, **Then** only the quiet background plays, and it steps back during a launch.
4. **Given** any of the three screens (landing page, flight, sky), **When** the visitor presses the mute button, or `M` in flight and in the sky, **Then** everything falls silent at once without a click, and the button says so.
5. **Given** they muted the site, **When** they reload or come back another day, **Then** it stays muted, and nothing for sound is fetched or set up.
6. **Given** a visitor whose very first press is the mute button, **When** they press it, **Then** no sound is heard at all.
7. **Given** the tab is hidden, **When** the visitor is elsewhere, **Then** the site is silent, and carries on when they return.

---

### User Story 2 - The terminal and the black hole (Priority: P2)

The terminal clacks like a real console: its keys, its switches, and a faint hum while it is on. The black hole takes the letters with a short falling zip, the asteroid passes and cracks, and whoever flies too close hears the pull before being garbage-collected.

**Why this priority**: these are the moments people remember, but the site already sounds complete without them.

**Independent Test**: open the terminal, type and leave it; come back to the landing page and watch one round; feed the void; fly into the trap.

**Acceptance Scenarios**:

1. **Given** the terminal is open over one of the three screens, **When** the visitor types, **Then** each key clacks slightly differently, and the hum ends when the terminal closes.
2. **Given** the visitor holds a key down or pastes a line, **When** the letters arrive, **Then** the clacks don't pile up.
3. **Given** the landing page with sound on, **When** the black hole eats the name, **Then** each letter has its zip and the asteroid its whoosh and crack, for one round per arrival.
4. **Given** a ship in the gravity trap, **When** it falls, **Then** a rumble grows with the pull and ends in the "garbage-collected" sound; **When** the autopilot frees it, **Then** the rumble fades.

---

### Edge Cases

- **The browser has no way to make sound, or refuses:** the site works as before, and the mute button isn't shown.
- **The sound's files don't arrive:** the same, without a message.
- **An iPhone in silent mode:** the site is silent too, and the visitor's own music goes on playing.
- **Storage is blocked:** the choice holds for the visit.
- **Two tabs of the site:** muting one mutes the other.
- **Several sounds at once** (landing while a card opens, many keys): the whole stays below a fixed loudness and never distorts.
- **The site switches to plain view or fails:** the sound ends with a short fade.
- **`M` in a text field or in the terminal** is the letter M.
- **The visitor plugs in or loses headphones:** the sound follows the device, and the site doesn't stop.

## Requirements *(mandatory)*

### Functional Requirements

**Starting and stopping**

- **FR-001**: No audio output may be created, and nothing heard, before the visitor's first click on something that can be pressed, or the key that turns the sound on (`M`, `mute`; D-150). Fetching the code ahead is allowed (D-148). That first press MUST be heard itself, unless it is the mute button or the sounds haven't arrived yet.
- **FR-002**: Sound MUST be on after that first press, unless the visitor muted the site before.
- **FR-003**: A mute button MUST always be in sight on the landing page, in flight, on an open card and in the sky, in the same place where possible. It MUST say whether the sound is on in shape and in words for screen readers, and work with mouse, touch and keyboard. Only in a very small window may an open card cover it (D-150).
- **FR-004**: `M` MUST do the same in flight, on an open card and in the sky, under the same focus rule as the flight keys (WCAG 2.1.4). The landing page has no such area, so there the button alone does it.
- **FR-005**: The choice MUST be remembered on the device only, and hold for the visit where nothing can be stored.
- **FR-006**: Settings in flight MUST have the same switch, in step with the button. In the terminal, which covers the button, a `mute` command MUST do it.
- **FR-007**: A hidden tab MUST be silent, and so MUST plain pages and the text below the hero.

**The sounds**

- **FR-008**: All sounds MUST be made in code, with no audio file and no outside service.
- **FR-009**: These moments MUST have a sound from the picked set: pressing a button, the launch, the trips to `/dev/null` and home, landing, a card opening and closing, the turn to the sky and back, terminal keys and switches, the terminal's hum, a letter eaten, the asteroid's return, text fed to the void, and the gravity trap with its end.
- **FR-010**: A sound MUST fit what is seen: it starts within 50 ms of its moment, and one that belongs to a movement ends or fades with it, also when the visitor skips or turns back.
- **FR-011**: The background MUST be clearly quieter than every movement sound (launch, landing, trap), repeat without a gap, and step back during a launch and in the trap.
- **FR-012**: Sounds MUST never add up to distortion. Frequent ones (keys, letters) MUST vary slightly and be limited in number.
- **FR-013**: On a phone the whole MUST be quieter than on a laptop, and still be heard on its small speaker.
- **FR-014**: With reduced motion the whoosh and the rumble MUST be softer, and the whoosh as short as the fade that replaces the movement. The ship's fall takes as long as ever, and so does its rumble.

**Access and cost**

- **FR-015**: Nothing may be said by sound alone, and nothing on the site may need it.
- **FR-016**: What sound needs MUST stay under 10 KB compressed and MUST NOT slow down the first view. The hero's own files MUST grow by less than 2 KB and a plain page's first load by less than 0.5 KB.
- **FR-017**: Sound MUST NOT cost frames: the frame rate budgets hold with it on.

### Key Entities

- **Sound choice**: on or muted, remembered on the device.
- **Moment**: something that happens on the site and has one sound.
- **Background**: what plays between the moments, and when it steps back.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In every test run, no audio output exists before the first press, and no audio file is ever requested.
- **SC-002**: From any of the three screens, one press silences the site within 100 ms, and it is still silent after a reload.
- **SC-003**: The background's average loudness is at least 6 dB below the quietest movement sound (launch, landing, trap) at its loudest, and the loudest possible mix never reaches the limit where it distorts.
- **SC-004**: Every moment in FR-009 has exactly one sound, and none is heard after its movement was skipped, beyond a short fade.
- **SC-005**: All of sound is under 10 KB compressed; a muted returning visitor sets up none of it.
- **SC-006**: The site runs at the same frame rate with sound on and off.
- **SC-007**: The mute button passes the accessibility checks on all three screens, at phone and laptop size and at 400 % zoom.
- **SC-008**: Diego listens to the finished site on a laptop, on headphones and on a phone, and finds no sound annoying after ten minutes.

## Assumptions

- Diego approved in the docs that sound is on after the first press ([10-sound.md](../../docs/features/10-sound.md)); this isn't asked again.
- One switch for everything: no volume slider and no separate switch for the background. The device has its own volume.
- Plain pages have no mute button, so they stay silent, also when the terminal opens there.
- Claude can measure loudness but not hear. How it sounds is always Diego's check.
- Out of scope, as in the feature file: a music player, sound from a direction, voices.
