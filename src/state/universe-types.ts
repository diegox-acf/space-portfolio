// The shapes plain code and the universe chunk share. Types only: importing this file adds no code.
import type { ComponentType } from 'react'
import type { Tier } from './tier.ts'

export type RunningTier = Exclude<Tier, 'none'>

export interface UniverseProps {
  tier: RunningTier
  /** Called once, when the scene has rendered its first frame (the twelfth segment). */
  onFirstFrame: () => void
  /** Called when the scene fails: plain view and the notice take over (FR-024). */
  onFail: () => void
}

/** What the universe chunk exports. */
export interface UniverseModule {
  Universe: ComponentType<UniverseProps>
}

/** What the loader reports while it works (data-model.md › Loading progress). */
export interface LoadProgress {
  /**
   * universe/files.json: still being read, listed (bytes count), or missing (`pnpm dev`: the
   * ring steps through milestones instead).
   */
  manifest: 'reading' | 'listed' | 'missing'
  bytesRead: number
  /** Total raw bytes the manifest lists; 0 until it is read. */
  bytesTotal: number
  /** The universe chunk has been imported. */
  codeLoaded: boolean
}

export const NO_PROGRESS: LoadProgress = {
  manifest: 'reading',
  bytesRead: 0,
  bytesTotal: 0,
  codeLoaded: false,
}
