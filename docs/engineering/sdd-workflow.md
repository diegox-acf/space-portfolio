# SDD workflow

How a feature goes from a doc to working code with **Spec Kit** (GitHub) and the **ECC** agents, and what to do when something changes halfway. SDD means spec-driven development: agree in writing on what to build, then build it and check the result against what was written.

Decisions behind this page: [D-025, D-033, D-035, D-043](../decisions.md).

## What each file is for

| File | Answers | Changes when |
|---|---|---|
| `docs/` | What the project is. **The source of truth** | A decision changes |
| `.specify/memory/constitution.md` | The rules every feature must pass, taken from `docs/` | A project-wide rule changes |
| `specs/NNN-feature/spec.md` | **What** this feature does and how we know it works | Its behaviour changes |
| `specs/NNN-feature/plan.md` | **How** we build it: structure, libraries, approach | The technical approach changes |
| `specs/NNN-feature/tasks.md` | The **steps**, in order, with checkboxes | Work is found, split or finished |
| Code and tests | The result | Always last |

Each level follows from the one above it. If two disagree, the higher one wins.

## The normal flow

```mermaid
flowchart TD
  D["docs/features/NN.md"] --> S["/speckit-specify + /speckit-clarify"]
  S --> A1{{"Diego approves the spec"}}
  A1 --> P["/speckit-plan"]
  P --> A2{{"Diego approves the plan"}}
  A2 --> T["/speckit-tasks + /speckit-analyze"]
  T --> I["/speckit-implement, one user story at a time"]
  I --> R["TypeScript + React reviewers"]
  R -->|next story| I
  R -->|all stories done| C["/speckit-converge"]
  C -->|gaps found| I
  C -->|converged| F["Final reviewers, then Playwright + axe"]
  F -->|problems found| I
  F --> A3{{"Diego tries it and approves"}}
  A3 --> M["Pull request, CI, merge, deploy"]
```

**Once, before the first feature:** `/speckit-constitution` writes the constitution from [vision.md](../vision.md), [quality.md](quality.md), [art-direction.md](../design/art-direction.md) and [motion.md](../design/motion.md).

**Then, for each feature** in [roadmap.md](../roadmap.md) order, on its own branch (`NNN-feature-name`):

| Step | Who | Diego |
|---|---|---|
| `/speckit-specify` with the feature file from `docs/features/` | Main session | – |
| `/speckit-clarify`; answers go back into the feature file and `decisions.md` | Main session | Answers questions, **approves the spec** |
| `/speckit-plan` with [architecture.md](architecture.md) and [stack.md](stack.md) as context | Main session | **Approves the plan** |
| `/speckit-tasks`, then `/speckit-analyze` to check that spec, plan and tasks agree | Main session | – |
| `/speckit-implement`, tests first for logic | Main session | – |
| Review after each user story | `typescript-reviewer` + `react-reviewer`, in parallel | – |
| `/speckit-converge`, repeated with implement until it reports "Converged" | Main session | – |
| Final review | `code-reviewer`, `a11y-architect` and, for 3D, `performance-optimizer`, in parallel | – |
| Browser and axe tests | `e2e-runner` (Playwright, Chromium) | **Tries it and approves** |

**What runs in parallel**

- **Reviewers:** yes. They only report; the main session makes the fixes.
- **Builders:** at most two, and only for `[P]` tasks in separate folders (for example terminal, sky, sound).
- **Tests:** one agent at a time, and only the tests a change touches. The full browser run happens on GitHub, on the pull request ([quality.md](quality.md) › The full browser run).
- **Features:** one at a time.

## Effort level

How hard Claude thinks at each step. Diego changes the level with `/effort`.

| Step | Effort |
|---|---|
| `/speckit-specify`, `/speckit-clarify`, `/speckit-plan`, `/speckit-analyze` | `xhigh` |
| `/speckit-tasks`, `/speckit-implement`, `/speckit-converge` | `high` |
| Small mechanical work (placeholder content, config, doc fixes) | `medium` |
| Hard tasks: security headers on a static export (01), black hole shaders (02), flight and camera (03) | `xhigh`, for that task only |

- Stay on `xhigh` until Diego approves the plan, then switch to `high`. `/speckit-analyze` is the exception: it goes back to `xhigh`.
- Go back to `xhigh` if the same task fails twice, or if the fix needs a plan change.
- Claude reminds Diego at the start of a step when the level should change, and names any hard tasks when `tasks.md` is finished.

## When something changes halfway

This is normal: some things only show up while building. The rule is: **find the highest file that is now wrong, fix it there first, then work down to the code.** Never leave the code doing something the spec doesn't say.

### Which file to start from

| What came up | Example | Start at | Diego |
|---|---|---|---|
| **The code is wrong**, the spec is right | Esc doesn't close a card | Code: a failing test, then the fix | – |
| **A step is missing or wrong** | No task for the print stylesheet | `tasks.md` | – |
| **The approach doesn't work** | A library can't do what the plan expected | `plan.md`, plus `stack.md` or `architecture.md` if they say the same | **Approves** |
| **The behaviour should change** | Landing needs a confirm step on phones | The feature file and `decisions.md`, then `spec.md` | **Approves** |
| **A project-wide rule or decision is wrong** | A budget can't be met | `decisions.md` and the affected doc, then the constitution, then the spec | **Approves** |
| **A new idea**, not needed now | "Planets could have weather" | [later.md](../later.md), and carry on | Decides later |

### Steps

1. **Pause** the affected task. Tasks that don't depend on it can continue.
2. **Save the state:** commit the work that passes its tests, so the change is easy to review and undo.
3. **Explain it to Diego** when the table asks for approval: what was found, which decision it touches, the options with their cost, and a recommendation.
4. **Edit from the top down**, starting at the file from the table. Edit the existing files; don't run `/speckit-specify` again, because it starts a new feature.
   - **Plan:** edit the affected part. If most of it is wrong, redo it with `/speckit-plan` and approve it again.
   - **Tasks:** edit by hand. `/speckit-tasks` writes the list again, which can lose the finished checkmarks. Finished tasks stay checked. If finished work has to change, add a new task for it.
5. **Check** with `/speckit-analyze`. It reports disagreements between spec, plan and tasks, and changes nothing.
6. **Continue** with `/speckit-implement`, then `/speckit-converge`.

### Special cases

- **The problem is in an earlier feature that is already merged:** fix it on its own branch from `main`, merge that, then bring `main` into the feature branch. This keeps the fix out of an unfinished feature.
- **The change is bigger than the feature:** finish or cut the current feature to something that works, then add the rest to the roadmap as a new feature.
- **The feature turns out to be a bad idea:** stop, record why in `decisions.md`, and close the branch without merging.

## Bugs after a feature is merged

No full SDD cycle. On a `fix/short-name` branch: write a test that fails because of the bug, fix it, run the touched tests, get a review, open a pull request. If the bug shows that a doc is wrong, fix the doc in the same pull request.

## After the merge

`specs/NNN-feature/` stays in the repo as a record of how the feature was built, and is not updated any more. Only `docs/` is kept current. Later changes to that feature start from `docs/`, with a new spec if they are big enough to need one.

## Commands

- The skills (`/speckit-…`) run in Claude's chat, one at a time.
- The command-line tool is pinned for this repo: `uvx --from specify-cli==1.5.1 specify …`.
- `/speckit-analyze` only reports. `/speckit-converge` only adds tasks. Neither one edits the spec, the plan or the code.
