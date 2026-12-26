'use client'

// "Enter the universe" (contracts/view-switching.md › Controls; feature 004 routes.md rules 25 to 27):
// in the plain header on every page, whenever the device can run the universe and the flight isn't
// showing. On a place's own page it loads behind the page, counting up, and arrives there; pressed
// again it stops. Elsewhere it opens the hero. Nothing shows until the start decision has run.
import { usePathname, useRouter } from 'next/navigation'
import { useJourney } from '../state/journey-store.ts'
import { modeStore, useMode } from '../state/mode-store.ts'
import { percent } from '../state/progress.ts'
import { isArrivable } from '../state/start-decision.ts'
import { announce } from '../ui/announcer.tsx'
import { Button } from '../ui/button.tsx'
import { switchToUniverse } from './switch-view.ts'

export function EnterUniverse({ places = [] }: { places?: readonly string[] }) {
  const pathname = usePathname()
  const router = useRouter()
  const can = useMode((state) => state.canEnter === true)
  const plain = useMode((state) => state.view === 'plain')
  const loaded = useMode((state) => state.universe === 'ready')
  const by = useMode((state) => state.arrival?.by)
  const count = useMode((state) => percent(state.progress))
  // Also from the start of a launch, whose page can have been left meanwhile.
  const flightShows = useJourney((state) => state.phase !== 'hero' && state.phase !== 'parked')
  // A shared link's page is just read: the button comes if the page wins.
  const offered = plain ? by !== 'address' : loaded && pathname !== '/' && !flightShows
  if (!can || !offered) return null

  const entering = by === 'button'
  const press = () => {
    const mode = modeStore().getState()
    if (entering) {
      mode.giveUp()
      announce('Stopped. Plain view on')
    } else if (isArrivable(pathname, places)) {
      if (!loaded) announce('Loading the universe')
      mode.enter(pathname)
    } else void switchToUniverse({ navigate: (href) => router.push(href) })
  }
  return (
    <Button small className="enter-universe" onClick={press}>
      {entering ? (
        <>
          {/* The count is for the eyes: a name that changes a hundred times would be read each time. */}
          <span className="enter-rest">Entering… </span>
          <span aria-hidden="true">{count}%</span> <span className="sr-only">press to stop</span>
        </>
      ) : (
        // A phone or a tablet shows "Enter": the header stays on one row beside `>_` (D-113, D-115).
        <span>
          Enter <span className="enter-rest">the universe</span>
        </span>
      )}
    </Button>
  )
}
