// The deep-space probes (extras): a box, a dish and two panels, baked into one model each, bobbing
// gently in place (the flight study).
import { BoxGeometry, ConeGeometry, Group } from 'three'
import { motion } from '../../../tokens/generated/tokens.ts'
import { bare, merged } from './build.ts'
import type { Body } from './body.ts'

function probeModel(): Group {
  const raw = new Group()
  raw.add(bare(new BoxGeometry(0.55, 0.4, 0.4), 'cream'))
  const dish = bare(new ConeGeometry(0.42, 0.25, 18, 1, true), 'cream')
  dish.rotation.z = Math.PI / 2
  dish.position.x = 0.45
  raw.add(dish)
  for (const s of [-1, 1]) {
    const panel = bare(new BoxGeometry(0.36, 0.02, 0.9), 'teal')
    panel.position.set(0, 0, s * 0.7)
    raw.add(panel)
  }
  return raw
}

export function createProbe(k: number): Body {
  const probe = merged(probeModel(), 0.035)
  probe.scale.setScalar(1.3)
  const holder = new Group()
  holder.add(probe)
  let t = k * 2
  return {
    object: holder,
    tick: ({ dt, reduced }) => {
      if (reduced) return
      t += dt
      probe.position.y = Math.sin(t * motion.ambient.probeBob) * 0.4
      probe.rotation.y += dt * motion.ambient.probeSpin
    },
  }
}
