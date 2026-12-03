import * as THREE from 'three';
import { MATERIAL_SPEC } from './materials';

/**
 * Tread-plate deck: the spec's deck material with its normal perturbed in the
 * fragment shader by a diamond-tread height field plus a little value noise.
 * No texture file: the pattern is a function of the plane's local position,
 * bump-mapped with screen-space derivatives (the same maths as three's
 * bumpmap chunk).
 */
export function createDeckMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: MATERIAL_SPEC.deck.color,
    metalness: MATERIAL_SPEC.deck.metalness,
    roughness: MATERIAL_SPEC.deck.roughness,
  });
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTread;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTread = position.xy;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vTread;
float treadHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float treadNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(treadHash(i), treadHash(i + vec2(1.0, 0.0)), u.x),
             mix(treadHash(i + vec2(0.0, 1.0)), treadHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float treadHeight(vec2 p) {
  vec2 q = p * 9.0;
  vec2 cell = floor(q);
  vec2 f = fract(q) - 0.5;
  float flip = mod(cell.x + cell.y, 2.0) < 1.0 ? 1.0 : -1.0;
  vec2 r = vec2(f.x + flip * f.y, f.y - flip * f.x) * 0.7071;
  float lug = smoothstep(0.1, 0.05, abs(r.y)) * smoothstep(0.34, 0.26, abs(r.x));
  return lug * 0.02 + treadNoise(p * 40.0) * 0.0015;
}`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  float h = treadHeight(vTread);
  vec2 dHdxy = vec2(dFdx(h), dFdy(h)) * 0.6;
  vec3 vSigmaX = dFdx(-vViewPosition);
  vec3 vSigmaY = dFdy(-vViewPosition);
  vec3 R1 = cross(vSigmaY, normal);
  vec3 R2 = cross(normal, vSigmaX);
  float fDet = dot(vSigmaX, R1);
  vec3 vGrad = sign(fDet) * (dHdxy.x * R1 + dHdxy.y * R2);
  normal = normalize(abs(fDet) * normal - vGrad);
}`,
      );
  };
  mat.customProgramCacheKey = () => 'ree-tread-plate';
  return mat;
}
