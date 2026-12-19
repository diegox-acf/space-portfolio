'use client'

// Runs the start decision once the page's own text has painted (FR-001, data-model.md › Start
// decision). Mounted once in the root layout. With plain view remembered it never loads the device
// check (FR-021); otherwise it imports that small chunk at idle. Loading the scene itself arrives
// with the loader (US1).
import { useEffect } from 'react'
import { modeStore, syncHtml } from '../state/mode-store.ts'
import { decideStart } from '../state/start-decision.ts'
import { startTier, type Capability } from '../state/tier.ts'
import { readViewChoice, visit } from '../state/view-choice.ts'

export type CheckCapability = () => Promise<Capability>

const checkDevice: CheckCapability = () =>
  import('../universe/capability.ts').then((module) => module.checkCapability())

function whenIdle(run: () => void): () => void {
  // Safari has no requestIdleCallback; a zero timeout still waits for the first paint's task.
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run)
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(run, 0)
  return () => clearTimeout(id)
}

export function UniverseGate({ check = checkDevice }: { check?: CheckCapability }) {
  useEffect(() => {
    const store = modeStore()
    const stopSync = syncHtml(store, document.documentElement)
    let cancelled = false

    const decide = async () => {
      const remembered = readViewChoice()
      const input = {
        route: window.location.pathname,
        quickWebGL2: 'WebGL2RenderingContext' in window,
        remembered,
        ...visit.get(),
      }
      const { getState } = store
      if (remembered === 'plain') {
        const result = decideStart({ ...input, tier: null, constrained: false })
        getState().stayPlain(result === 'offer')
        return
      }
      let capability: Capability
      try {
        capability = await check()
      } catch {
        capability = {
          webgl2: false,
          gpuTier: 0,
          isMobile: false,
          saveData: false,
          slow: false,
          reducedMotion: false,
          coarsePointer: false,
        }
      }
      if (cancelled) return
      const tier = startTier(capability)
      const result = decideStart({
        ...input,
        tier,
        constrained: capability.saveData || capability.slow,
      })
      if (result === 'start') {
        getState().start()
        getState().checked(tier)
      } else {
        getState().stayPlain(result === 'offer')
      }
    }

    const cancelIdle = whenIdle(() => void decide())
    return () => {
      cancelled = true
      cancelIdle()
      stopSync()
    }
  }, [check])

  return null
}
