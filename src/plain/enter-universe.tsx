'use client'

// "Enter the universe" (contracts/view-switching.md › Controls; FR-020): in the plain header on
// every page, when the device can run the universe. Nothing shows until the start decision has
// run, and it hides itself if the device check finds the universe can't run.
import { useRouter } from 'next/navigation'
import { useMode } from '../state/mode-store.ts'
import { Button } from '../ui/button.tsx'
import { switchToUniverse } from './switch-view.ts'

export function EnterUniverse() {
  const shown = useMode((state) => state.view === 'plain' && state.canEnter === true)
  const router = useRouter()
  if (!shown) return null
  return (
    <Button
      small
      className="enter-universe"
      onClick={() => void switchToUniverse({ navigate: (href) => router.push(href) })}
    >
      Enter the universe
    </Button>
  )
}
