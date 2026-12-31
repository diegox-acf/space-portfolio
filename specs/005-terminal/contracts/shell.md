# Contract: The Shell

What each command prints. Names are resolved as in [data-model.md](../data-model.md#file-system). Bright text is shown **bold** here. `<name>` in a message is what was typed.

## Prompt

`diegox@space:~$` on a laptop, `~$` on a phone, with the folder after `~`: `~/projects$`. The name is the nickname from the content, in small letters.

## Commands

| Typed | Printed |
|---|---|
| `help` | The table below |
| `ls [folder]` | One row per item: name (pressable; folders end in `/`; its command holds the whole path, so it also works after `cd`), then title · where it lives. Options such as `-a` are ignored. For a place: its own row |
| `cd [folder]` | Nothing; the prompt changes. Without a name: the top folder |
| `cat <name>` | [Place text](../data-model.md#place-text), then a gap and `open <name>  flies there and lands`, or `goes to its page` on a plain page and for `/dev/null`. `open <name>` is pressable |
| `open <name>` | [O13 to O19](./overlay.md#travelling) |
| `whoami` | **Full name** · nickname · the still tagline |
| `plot` | The black hole; the disk turns for six seconds |
| `patch` | DIEGO✦ in big letters, then `EST. <year> - SOFTWARE DEVELOPER`; the year and the job title come from the content |
| `echo <text>` | The text; an empty line without one |
| `echo <text> > /dev/null` | `› the void accepts your offering.` then `[ok] 0 bytes kept` |
| `date` | Today on the visitor's device, as `2026-12-25`; then tonight's sky, once it is worked out ([feature 009](../../009-real-time-sky/contracts/tonight.md)) |
| `colophon` | The text of the `/colophon` page |
| `history` | The commands of this visit, numbered from 1, this one included |
| `clear` | Empties the screen |
| `mute` | Turns the sound off, or on again, and prints which (feature 010, `specs/010-sound/contracts/controls.md`) |
| `reboot` | Empties the screen and plays the boot log; folder and history stay |
| `exit` | Powers off |
| `sudo …` | `diego is not in the sudoers file. This incident will be reported.` |
| `rm -rf /` (also `/*`, `-fr`) | The panic, below |
| Nothing | A new prompt |
| Anything else, also other uses of `rm` and `>` | `?SYNTAX ERROR` |

**`help`** lists, in this order: `ls [folder]` what is here · `cd <folder>` change folder · `cat <name>` read it here · `open <name>` fly there and land (`go to its page` on a plain page) · `whoami` who built this · `plot` · `patch` drawings · `date` today, and what is up tonight · `colophon` how it is built · `history` · `clear` your commands · `echo "…" > /dev/null` feed the void · `mute` sound off, or on again (feature 010, D-149) · `reboot` · `exit` start again · power off. It ends with `Tab completes names; on an empty line it moves on. Ctrl + backtick opens and closes.`, except where a finger is the main pointer; a zoomed laptop shows it too. `sudo` and `rm` aren't listed, and Tab doesn't offer them either: they are left to be found.

**The panic**, one line every 0.42 s and the last after 0.9 s, at most 3 s, all at once with reduced motion. Like the turning disk, it ends at a key, a tap, a new command, a hidden tab or closing, and then shows whole:

```text
PANIC: UNLINKING /universe
/planets ....... gone
/satellites .... gone
/you ...........
nice try.
```

## Messages

| When | Printed |
|---|---|
| `cat` or `open` without a name | `cat: what? Try ls` |
| `cat` or `open` with a folder | `cat: <name> is a folder. Try ls <name>` |
| `cd` with a place | `cd: <name> is not a folder. Try cat <name>` |
| A name that doesn't exist | `cat: <name>: not found. Try ls` (also `cd`, `ls`, `open`) |
| A name in several folders | `cat: <name> is in two places: projects/<name>, extras/<name>` |

What was typed is always printed as text, never as HTML.

## Boot log

First opening of a visit, and `reboot`. At most 4 s (2.8 s planned).

```text
DIEGOX·1 MONITOR · REV 1.0
MEMORY 64K................ OK
LOADING UNIVERSE.......... OK
PATCH..................... OK

(the patch drawing)

TYPE help FOR COMMANDS          (phone: TAP A KEY, OR TYPE help)
```

The first line uses the nickname from the content.

Any key or tap finishes it at once. A letter that finishes it is also typed, so nothing typed is lost; Esc closes the terminal. With reduced motion it prints whole.

## Keys on the command line

| Key | Does |
|---|---|
| Enter | Runs the line |
| ↑ · ↓ | Earlier and later commands; ↓ past the last gives back what was being typed |
| Tab, with something typed | Completes a command, or a name after `ls`, `cd`, `cat`, `open`. Several matches: the common part, and a second Tab lists them, once. No match: nothing. A command or a place completes with a space after it, a folder with `/`. The list shows the line it was asked for, but nothing runs: history and chips stay as they are |
| Tab on an empty line, Shift+Tab | Moves the focus |
| Space on an empty line, with MORE showing | The next screen |
| PageDown · PageUp | The next or previous screen |
| Esc · Ctrl + backtick | Closes |

After `cd`, only folders are offered. Completion also offers names from other folders when nothing in this one matches, as resolving does. There a folder completes to its whole path (`cd /extras/`), since a name with a `/` is looked for in the current folder, and a name in two folders is listed with both paths.

## Chips (phone layout)

In order, sliding sideways: `open <lastRead>` (only right after a `cat`) · at the top folder `help`, `ls`, `whoami`, the folder's items with `projects/` first, `plot` · in a folder its items, `cd ..`, `help`, `ls` · always last, `exit`.

A folder's chip runs `cd`, a place's chip runs `cat`. `open` uses the place's name, or its whole path where the name alone means another place. A chip runs at once, prints its command, and never opens the keyboard.

## Tests

Unit, written first: `terminal-parse`, `terminal-tree`, `terminal-commands` (every row above, on a laptop and a phone, plain and universe), `terminal-complete`, `terminal-session` (history, draft, limits), `terminal-lamps`, `terminal-drawings` (every width from 24 to 80 columns), `terminal-markdown`, `terminal-chips`. Component: `terminal-text` compares `cat` with the rendered plain page of **every** place, and `colophon` with its page. Left out of the comparison, because only one side has them: where a place lives in space, the last line that offers `open`, link addresses, and the pages' own intro lines, patch and navigation.
