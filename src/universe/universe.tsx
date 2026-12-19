'use client'

// The universe entry: the only module the loader imports (research R5). Everything 3D lives behind
// this file. US1 draws the sky only; US2 replaces it with the Observatory.
import { Canvas, useThree, type RootState } from '@react-three/fiber'
import { Component, useCallback, useEffect, useRef, type ReactNode } from 'react'
import { palette } from '../../tokens/generated/tokens.ts'
import { DPR_CAP } from '../state/tier.ts'
import type { UniverseProps } from '../state/universe-types.ts'

/** The finalize step finds the universe's chunks by this string (contracts/commands.md). */
export const UNIVERSE_MARKER = 'sp:universe-entry'

/**
 * Catches errors from the 3D tree, such as a WebGL context that can't be created, and hands them
 * to `onFail` (FR-024). The first of the three capture points in research R6; T058 adds the
 * frame driver's catch and the lost-context listener.
 */
class UniverseBoundary extends Component<{ onFail: () => void; children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** Draws again when the canvas changes size; the frame driver (US2) takes this over. */
function RenderOnResize() {
  const size = useThree((state) => state.size)
  const advance = useThree((state) => state.advance)
  useEffect(() => {
    advance(performance.now())
  }, [size, advance])
  return null
}

export function Universe({ tier, onFirstFrame, onFail }: UniverseProps) {
  const firstFrame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(firstFrame.current), [])
  const created = useCallback(
    (state: RootState) => {
      firstFrame.current = requestAnimationFrame((time) => {
        state.advance(time)
        onFirstFrame()
      })
    },
    [onFirstFrame],
  )
  return (
    <div className="universe-scene" data-entry={UNIVERSE_MARKER}>
      <UniverseBoundary onFail={onFail}>
        <Canvas
          frameloop="never"
          dpr={[1, DPR_CAP[tier]]}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={created}
          aria-hidden="true"
        >
          <color attach="background" args={[palette.sky]} />
          <RenderOnResize />
        </Canvas>
      </UniverseBoundary>
    </div>
  )
}
