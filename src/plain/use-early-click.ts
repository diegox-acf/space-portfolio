import { useLayoutEffect, useRef, type RefObject } from 'react'

/**
 * For a switch written into the page's HTML: a click before this code arrived moved it, and nobody
 * heard it. `heard` gets what the visitor chose, once. Without such a click nothing is called.
 */
export function useEarlyClick(
  heard: (checked: boolean) => void,
): RefObject<HTMLInputElement | null> {
  const input = useRef<HTMLInputElement>(null)
  useLayoutEffect(() => {
    const { checked, defaultChecked } = input.current!
    if (checked !== defaultChecked) heard(checked)
  }, [heard])
  return input
}
