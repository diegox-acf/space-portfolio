'use client'

// The land prompt (US2, contracts/flight-dom.md › Land prompt): the destination in range, with
// "E to land" on a laptop and the round Land button (bottom right) on a phone. Until feature 04,
// Land opens the destination's plain page (D-076, flight-routes rule 5).

export interface LandPromptProps {
  dest: { id: string; name: string } | null
  coarse: boolean
  onLand: (id: string) => void
}

export function LandPrompt({ dest, coarse, onLand }: LandPromptProps) {
  if (!dest) return null
  return (
    <div className="land-prompt" data-dest={dest.id}>
      <span id="land-name" className="land-prompt-name">
        {dest.name}
      </span>
      {' · '}
      {coarse ? (
        <button
          type="button"
          className="land"
          aria-describedby="land-name"
          onClick={() => onLand(dest.id)}
        >
          Land
        </button>
      ) : (
        <span>E to land</span>
      )}
    </div>
  )
}
