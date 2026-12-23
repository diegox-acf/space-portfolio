// Ink outlines by inverted hull (r3f-scene skill): a back-face copy pushed out along its normals,
// in the ink colour. One material per thickness, one hull per geometry, both shared.
import { BackSide, BufferGeometry, Color, ShaderMaterial } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { palette } from '../../../tokens/generated/tokens.ts'
import { shared, track } from './toon.ts'

const vertexShader = /* glsl */ `
  uniform float thickness;
  void main() {
    vec4 lp = vec4(position, 1.0);
    vec3 n = normal;
    #ifdef USE_INSTANCING
      // Instanced hulls (the System's belt and ring, feature 003): each instance's own transform.
      lp = instanceMatrix * lp;
      n = mat3(instanceMatrix) * n;
    #endif
    vec4 wp = modelMatrix * lp;
    vec3 wn = normalize(mat3(modelMatrix) * n);
    wp.xyz += wn * thickness;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 color;
  void main() {
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export const outlineMaterial = (thickness: number) =>
  shared(`outline:${thickness}`, () => {
    const material = new ShaderMaterial({
      uniforms: { color: { value: new Color(palette.ink) }, thickness: { value: thickness } },
      vertexShader,
      fragmentShader,
      side: BackSide,
    })
    // Freed with the scene (disposeMaterials), not when a layout rebuilds its meshes.
    material.userData.shared = true
    return material
  })

const hulls = new WeakMap<BufferGeometry, BufferGeometry>()

/** The geometry with shared vertices and smooth normals, so the hull has no cracks. */
export function hullOf(geometry: BufferGeometry): BufferGeometry {
  let hull = hulls.get(geometry)
  if (!hull) {
    const copy = new BufferGeometry()
    copy.setAttribute('position', geometry.getAttribute('position').clone())
    if (geometry.index) copy.setIndex(geometry.index.clone())
    hull = track(mergeVertices(copy, 1e-4))
    copy.dispose()
    hull.computeVertexNormals()
    // Freed with the scene (disposeMaterials), not when a layout rebuilds its meshes.
    hull.userData.shared = true
    hulls.set(geometry, hull)
  }
  return hull
}
