// The disk's colour bands and their highlight inks (D-053, black hole E): sun → orange → red →
// dark orange, each with a lighter streak, edged in ink.
import { Color } from 'three'
import { palette } from '../../../tokens/generated/tokens.ts'

export const bandUniforms = () => ({
  c0: { value: new Color(palette.sun) },
  c1: { value: new Color(palette.orange) },
  c2: { value: new Color(palette.red) },
  c3: { value: new Color(palette.orangeInk) },
  h0: { value: new Color(palette.paper) },
  h1: { value: new Color(palette.sun) },
  h2: { value: new Color(palette.orange) },
  h3: { value: new Color(palette.red) },
  ink: { value: new Color(palette.ink) },
})

export const flatVertex = /* glsl */ `
  varying vec2 vP;
  void main() {
    vP = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
