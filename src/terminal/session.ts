// One visit to the terminal (data-model.md › Session), in memory from the first opening until the
// page is reloaded: nothing typed is stored on the device.
import { createStore, type StoreApi } from 'zustand/vanilla'
import { terminal } from '../../tokens/generated/terminal.ts'
import type { Line } from './lines.ts'
import { TOP } from './tree.ts'

/** One command and its result, or the boot log. */
export interface Block {
  id: number
  /** The folder it ran in; null for the boot log. */
  cwd: string | null
  /** As typed. */
  command: string
  lines: Line[]
}

export interface SessionState {
  booted: boolean
  cwd: string
  blocks: Block[]
  history: string[]
  /** 0 to `history.length`, which is the new line. */
  position: number
  draft: string
  /** The place the last command read. */
  lastRead: string | null
  /** The printed block that got its lines last, new each time. */
  filled: { id: number } | null

  boot: (lines: Line[]) => void
  ran: (command: string, lines: Line[]) => void
  /** What was worked out for a block after it was printed, if it is still there. */
  fill: (id: number, lines: Line[]) => void
  /** What Tab found, under the line it was pressed on. That line isn't run. */
  list: (typed: string, lines: Line[]) => void
  goTo: (folder: string) => void
  read: (place: string) => void
  clear: () => void
  /** ↑ and ↓: what the command line then shows. */
  earlier: (typed: string) => string
  later: (typed: string) => string
  /** The console closes with this still on the command line. */
  leave: (typed: string) => void
}

export type SessionStore = StoreApi<SessionState>

export function createSession(): SessionStore {
  let id = 0
  return createStore<SessionState>()((set, get) => {
    const print = (block: Omit<Block, 'id'>) =>
      [...get().blocks, { ...block, id: ++id }].slice(-terminal.limit.blocks)
    return {
      booted: false,
      cwd: TOP,
      blocks: [],
      history: [],
      position: 0,
      draft: '',
      lastRead: null,
      filled: null,

      boot: (lines) => set({ booted: true, blocks: print({ cwd: null, command: '', lines }) }),
      ran: (command, lines) => {
        const typed = command.trim()
        const history = typed
          ? [...get().history, typed].slice(-terminal.limit.commands)
          : get().history
        set({
          blocks: print({ cwd: get().cwd, command, lines }),
          history,
          position: history.length,
          draft: '',
          lastRead: null,
        })
      },
      fill: (id, lines) => {
        const { blocks } = get()
        if (!blocks.some((block) => block.id === id)) return
        set({
          blocks: blocks.map((block) => (block.id === id ? { ...block, lines } : block)),
          filled: { id },
        })
      },
      list: (command, lines) => set({ blocks: print({ cwd: get().cwd, command, lines }) }),
      goTo: (cwd) => set({ cwd }),
      read: (lastRead) => set({ lastRead }),
      clear: () => set({ blocks: [] }),
      earlier: (typed) => {
        const { history, position } = get()
        if (position === 0) return typed
        if (position === history.length) set({ draft: typed })
        set({ position: position - 1 })
        return history[position - 1]!
      },
      later: (typed) => {
        const { history, position, draft } = get()
        if (position === history.length) return typed
        set({ position: position + 1 })
        return history[position + 1] ?? draft
      },
      leave: (typed) => {
        const { history, position, draft } = get()
        // An earlier command is on the line: what was being typed is the draft already.
        set({ draft: position === history.length ? typed : draft, position: history.length })
      },
    }
  })
}

let visit: SessionStore | undefined

/** The visit's session: it outlives the console, which is mounted anew on each opening. */
export const visitSession = (): SessionStore => (visit ??= createSession())

/** For tests: start the next test with a fresh visit. */
export function resetVisitSession(): void {
  visit = undefined
}
