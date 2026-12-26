// The orange panel (D-050): lamps that show what is typed, and switches that flick. All of it is
// for the eyes only.
import { useEffect, useState } from 'react'
import { terminal } from '../../tokens/generated/terminal.ts'
import { ADDRESS_LAMPS, bits, dataBits } from './lamps.ts'

const SWITCHES = 12
const FLICKED = 3

function Lamps({ name, lamps }: { name: string; lamps: boolean[] }) {
  return (
    <div className="terminal-lamps" data-name={name} data-bits={lamps.map(Number).join('')}>
      <b className="terminal-label">{name}</b>
      {lamps.map((on, i) => (
        <i key={i} className="terminal-lamp" data-on={on} />
      ))}
    </div>
  )
}

/** Three of the twelve, others each time. */
const flicked = (commands: number) =>
  Array.from({ length: FLICKED }, (_, i) => (commands * 5 + i * 4) % SWITCHES)

function Switches({ commands, still }: { commands: number; still: boolean }) {
  /** The command whose flick is over. */
  const [settled, setSettled] = useState(commands)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(commands), terminal.time.switch)
    return () => clearTimeout(timer)
  }, [commands])
  const down = still || settled === commands ? [] : flicked(commands)
  return (
    <div className="terminal-switches">
      <b className="terminal-label">SWITCHES</b>
      {Array.from({ length: SWITCHES }, (_, i) => (
        <i key={i} className="terminal-switch" data-down={down.includes(i)} />
      ))}
    </div>
  )
}

export function Panel({
  position,
  typed,
  commands,
  still,
}: {
  position: number
  typed: string
  /** How many commands ran since it opened. */
  commands: number
  still: boolean
}) {
  return (
    <div className="terminal-panel" aria-hidden="true">
      <Lamps name="ADDRESS" lamps={bits(position, ADDRESS_LAMPS)} />
      <Lamps name="DATA" lamps={dataBits(typed)} />
      <Switches commands={commands} still={still} />
    </div>
  )
}
