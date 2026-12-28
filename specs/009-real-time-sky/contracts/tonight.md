# Contract: Tonight in words

One calculation, three readers: the page, the terminal and the screen readers' text in the sky. For the same place and moment they always say the same.

## The plain page at `/sky`

```text
h1  Tonight's sky
    Tonight's sky from Madrid. (The sun is up; showing tonight at 22:00.)
h2  The Moon          [phase], [n] % lit, [height] in the [direction]   |  below the horizon
h2  Planets           Jupiter: high in the south-east …                 |  No planet is up
h2  Constellations    the names, in one paragraph
h2  Diego's stack     by category, as on the Stack page
```

- **In the HTML the build writes:** the heading, one paragraph on what the page works out, and the stack. That is what a visitor without scripting and a search engine get. "This page works out tonight's sky for your city. It needs scripting for that."
- **After the first paint** the summary replaces that paragraph. Its place is kept free, so nothing below moves.
- **It isn't kept up to date** while the page is open. A line says the time it is for.
- "use my location" is here too, with the same words and messages.
- **If the file fails:** "Tonight's sky can't be worked out right now", and the rest of the page stays.

## The terminal

```text
/ $ date
[YYYY-MM-DD]
MOON     [phase], [n] % lit
PLANETS  Jupiter, Saturn
FOR      Madrid, now

/ $ cat sky
```

- `date` prints its first line at once. The other lines follow in the same block when the calculation is there.
- **No planet up:** `PLANETS  none above the horizon`.
- **By day:** `FOR      Madrid, tonight at 22:00`.
- **Exact location:** `FOR      your location, now`.
- `cat sky` prints the last three lines, and `› open sky` as a name that can be pressed, like every place.
- **If the file fails:** `date` prints only the date; `cat sky` prints "The sky can't be worked out right now."
- `ls` in the top folder lists `sky`, and Tab completes it. `help` says that `date` also tells what is up tonight.

## The colophon

New section "Night sky": the star positions are Wikidata's (public domain), the places of the time zones come from the time zone database (public domain), the lines are ours, the Moon and the planets are drawn larger than life, and the sky is always drawn dark.
