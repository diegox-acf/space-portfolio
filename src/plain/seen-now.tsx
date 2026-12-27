'use client'

import { useEffect } from 'react'
import { record, type NowRead } from '../state/seen-now.ts'

/** The place around it is being read (feature 007, FR-024). Shows nothing. */
export function SeenNow({ read }: { read: NowRead | null }) {
  useEffect(() => record(read), [read])
  return null
}
