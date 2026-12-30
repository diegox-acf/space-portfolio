// Waiting for the page's own text before anything else is fetched: the universe (feature 002 FR-004),
// the ship cursor (feature 008 FR-023) and the sounds (feature 010).
import { motion } from '../../tokens/generated/tokens.ts'

/** `latest`: runs after so many ms in any case; a scene drawn without a graphics card leaves no idle. */
export function whenIdle(run: () => void, latest?: number): () => void {
  // Safari has no requestIdleCallback; a zero timeout runs after the current task.
  if (typeof window.requestIdleCallback === 'function') {
    const id = window.requestIdleCallback(run, latest ? { timeout: latest } : undefined)
    return () => window.cancelIdleCallback(id)
  }
  const id = setTimeout(run, 0)
  return () => clearTimeout(id)
}

const FIRST_TEXT = 'first-contentful-paint'

/**
 * Runs `run` once the page's text is on screen, then at idle (feature 002 FR-004: the name paints
 * before any universe file). An idle callback alone can fire before the first paint, and the second
 * animation frame starts once the first is drawn, which can be before it is on screen. So where the
 * browser reports its paints, that report decides; it is not waited for longer than one scene.
 */
export function afterFirstPaint(run: () => void): () => void {
  let stopWaiting = () => {}
  let cancelIdle = () => {}
  const painted = () => {
    stopWaiting()
    cancelIdle = whenIdle(run)
  }
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (
        typeof PerformanceObserver === 'undefined' ||
        !PerformanceObserver.supportedEntryTypes?.includes('paint')
      ) {
        painted()
        return
      }
      const timer = setTimeout(painted, motion.duration.scene)
      const observer = new PerformanceObserver((list) => {
        if (list.getEntriesByName(FIRST_TEXT).length > 0) painted()
      })
      stopWaiting = () => {
        clearTimeout(timer)
        observer.disconnect()
      }
      // Buffered: the paint may already have been reported.
      observer.observe({ type: 'paint', buffered: true })
    })
  })
  return () => {
    cancelAnimationFrame(frame)
    stopWaiting()
    cancelIdle()
  }
}
