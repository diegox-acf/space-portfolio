# Contract: The terminal

The hidden entry is not in the tree (`buildTree`): `resolve` finds it by its name only. It is named `.planet-404`, `/.planet-404` or `~/.planet-404`, from any folder, like every other name.

| Typed | Before it is found | After |
|---|---|---|
| `ls` | No trace | No trace |
| `ls -a`, `-la`, `--all`, of the top folder | The usual list, then `.planet-404` | The same |
| `ls -a` elsewhere | As `ls` | As `ls` |
| `cat .planet-404` | The card's text; then it is found, announced once | The card's text |
| `open .planet-404` in the universe | Powers off, flies there, lands; found when the card opens. From the hero, by a launch | The same |
| `open .planet-404` on a plain page | `open: there is no way there from a plain page. Try cat .planet-404` | The same |
| `open .planet-404` on the home page, scrolled past the hero | As on a plain page (D-092: that visitor is reading) | The same |
| `cd .planet-404` | The answer for any entry that isn't a folder | The same |
| `whoami --really` | `not yet… keep exploring` | Every off-CV fact |
| `whoami`, with anything else after it | As today | As today |
| `help` | No trace | No trace |
| Tab after `.` or `.p` | Nothing | Completes `.planet-404` after `cat` and `open` |
| Suggestions on a phone | No trace | `whoami --really`, in the top folder |

**The card's text**: title and kicker as every place prints them, the facts, then "Yours to keep" with the two addresses, and the command. With no facts: "Nobody has handed anything in yet."

The text and the card come from the same content and labels; `terminal-text.test.tsx` compares them as it does for every place.
