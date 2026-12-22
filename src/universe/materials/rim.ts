// Rim light: a dark shape whose edge facing the black hole is printed in a light ink (the study's
// H1 hill and observatory). `L` is the direction to the black hole, set by the scene.
import { Color, ShaderMaterial, Vector3 } from 'three'

const vertexShader = /* glsl */ `
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 base, rim, L;
  uniform float edge;
  varying vec3 vN;
  varying vec3 vV;
  void main() {
    vec3 n = normalize(vN);
    float ndl = dot(n, L);
    float ndv = dot(n, normalize(vV));
    gl_FragColor = vec4((ndl > .18 && ndv < edge) ? rim : base, 1.0);
    #include <colorspace_fragment>
  }
`

/** A new material per layout: `clearNear` disposes it, so it stays out of the module cache. */
export function rimMaterial(base: string, rim: string, edge: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: {
      base: { value: new Color(base) },
      rim: { value: new Color(rim) },
      edge: { value: edge },
      L: { value: new Vector3(0.4, 0.4, -0.8).normalize() },
    },
    vertexShader,
    fragmentShader,
  })
}
