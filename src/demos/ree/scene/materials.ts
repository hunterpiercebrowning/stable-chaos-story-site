import * as THREE from 'three';

/**
 * Scene materials (spec section 4). These values are the spec; do not
 * substitute. One instance of each is shared by every mesh that uses it;
 * modules that fade or clip clone the material they need to vary.
 */

export interface Materials {
  stainless: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  deck: THREE.MeshStandardMaterial;
  piping: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
  gasket: THREE.MeshStandardMaterial;
  cassetteBody: THREE.MeshStandardMaterial;
  resin: THREE.MeshStandardMaterial;
}

export const MATERIAL_SPEC = {
  stainless: { color: '#c9ced3', metalness: 0.85, roughness: 0.32 },
  frame: { color: '#7d848b', metalness: 0.9, roughness: 0.5 },
  accent: { color: '#2e4a5c', metalness: 0.15, roughness: 0.6 },
  deck: { color: '#5a6169', metalness: 0.8, roughness: 0.62 },
  piping: { color: '#b8bec4', metalness: 0.95, roughness: 0.22 },
  glass: { color: '#dfeef5', metalness: 0.0, roughness: 0.05 },
  gasket: { color: '#26292c', metalness: 0.0, roughness: 0.9 },
  cassetteBody: { color: '#e8e4d9', metalness: 0.1, roughness: 0.55 },
  resin: { color: '#c6a86b', metalness: 0.0, roughness: 0.85 },
} as const;

/** Resin bed colours for the loading ramp: unloaded is the spec resin, loaded leans to the rare-earth green. */
export const RESIN_UNLOADED = new THREE.Color(MATERIAL_SPEC.resin.color);
export const RESIN_LOADED = new THREE.Color('#1d9e75');

/** Stream and status colours used inside the scene. */
export const SCENE_COLORS = {
  rareEarth: '#1d9e75',
  impurity: '#888780',
  reagent: '#ba7517',
  product: '#7f77dd',
  water: '#378add',
  lampRunning: '#1d9e75',
  lampIdle: '#96a1ac',
  lampAttention: '#d8a030',
  caution: '#d85a30',
  backdropDark: '#0e1216',
  backdropLight: '#e9edf1',
} as const;

const std = (spec: { color: string; metalness: number; roughness: number }) =>
  new THREE.MeshStandardMaterial({ color: spec.color, metalness: spec.metalness, roughness: spec.roughness });

/**
 * Builds the shared set. `transmissive` is the Full tier's physical viewport
 * glass; the Reduced tier gets a flat translucent material instead.
 */
export function createMaterials(transmissive: boolean): Materials {
  const glass = transmissive
    ? new THREE.MeshPhysicalMaterial({
        color: MATERIAL_SPEC.glass.color,
        metalness: MATERIAL_SPEC.glass.metalness,
        roughness: MATERIAL_SPEC.glass.roughness,
        transmission: 0.92,
        thickness: 0.02,
        transparent: true,
      })
    : new THREE.MeshStandardMaterial({
        color: MATERIAL_SPEC.glass.color,
        metalness: MATERIAL_SPEC.glass.metalness,
        roughness: MATERIAL_SPEC.glass.roughness,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      });
  return {
    stainless: std(MATERIAL_SPEC.stainless),
    frame: std(MATERIAL_SPEC.frame),
    accent: std(MATERIAL_SPEC.accent),
    deck: std(MATERIAL_SPEC.deck),
    piping: std(MATERIAL_SPEC.piping),
    glass,
    gasket: std(MATERIAL_SPEC.gasket),
    cassetteBody: std(MATERIAL_SPEC.cassetteBody),
    resin: std(MATERIAL_SPEC.resin),
  };
}
