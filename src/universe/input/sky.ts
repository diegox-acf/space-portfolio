// Where a tap or drag counts as "on the sky": the 3D canvas or the hero's own box, never its text or
// a control, and only within the hero's height (the canvas layer can reach past it).

export function onSky(target: EventTarget | null, clientY: number): boolean {
  const hero = document.querySelector('.hero')
  if (!hero || !(target instanceof Element)) return false
  if (target !== hero && !target.closest('.universe-layer')) return false
  const box = hero.getBoundingClientRect()
  return clientY >= box.top && clientY <= box.bottom
}
