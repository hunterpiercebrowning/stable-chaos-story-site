import * as THREE from 'three';
import type { CassetteFormat } from '../../content/types';
import { RESIN_LOADED, RESIN_UNLOADED, SCENE_COLORS } from '../materials';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, Kit, lamp, pipe } from './parts';

/**
 * M04 Cassette bay, the focal module. Four transparent columns ride a rotary
 * carousel. During Load the loading front travels down the lead bed
 * (`snap.leadFront`); at breakthrough the lead outlet's UV flow cell turns
 * green, the lag bed starts loading (`snap.lagFront`) and the carousel
 * indexes 90° so the lag column becomes lead (`snap.carouselIndex`). After
 * Load the bed colour follows the bound inventory (`snap.bedLoad`).
 */

const COLUMNS = 4;
const BED_SEGMENTS = 14;
const R = 0.2;
const CZ = -0.05;
const BED_BOTTOM = 0.36;
const BED_TOP = 1.1;

/** Unloaded resin colour per cassette format: whole-cell is paler and granular. */
const FORMAT_RESIN: Record<CassetteFormat, { color: THREE.Color; roughness: number }> = {
  bead: { color: RESIN_UNLOADED.clone(), roughness: 0.85 },
  'whole-cell': { color: new THREE.Color('#e3dcc4'), roughness: 1 },
  membrane: { color: new THREE.Color('#d8cfb8'), roughness: 0.7 },
  monolith: { color: new THREE.Color('#b99d66'), roughness: 0.6 },
};

export const buildM04: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;

  // Fixed base: turntable, hub and one RFID reader ring per slot.
  const rfid = kit.part('rfid');
  cylinder(kit, kit.group, accent, 0.34, 0.06, [0, 0.12, CZ], 36);
  const rfidMat = lamp(kit, '#378add');
  for (let k = 0; k < COLUMNS; k++) {
    const a = (k * Math.PI) / 2;
    const ring = kit.mesh(new THREE.TorusGeometry(0.075, 0.008, 6, 24), rfidMat, rfid);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(Math.sin(a) * R, 0.2, CZ + Math.cos(a) * R);
  }

  // The rotating carousel. Each part below is a group inside it, so every
  // column's pieces turn together while the callout still names the part.
  const carousel = new THREE.Group();
  carousel.position.set(0, 0, CZ);
  kit.group.add(carousel);
  const carouselPart = kit.part('carousel', carousel);
  cylinder(kit, carouselPart, stainless, 0.3, 0.025, [0, 0.19, 0], 36);
  cylinder(kit, carouselPart, stainless, 0.3, 0.02, [0, 1.3, 0], 36);
  cylinder(kit, carouselPart, frame, 0.03, 1.12, [0, 0.75, 0], 12);
  cylinder(kit, carouselPart, piping, 0.016, 0.16, [0, 1.39, 0], 12);
  for (let k = 0; k < COLUMNS; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    box(kit, carouselPart, frame, [0.015, 1.1, 0.015], [Math.sin(a) * 0.27, 0.75, Math.cos(a) * 0.27]);
  }
  // The fixed outlet header above the carousel's rotary union.
  pipe(kit, kit.group, piping, [
    [0, 1.47, CZ],
    [-0.3, 1.47, CZ],
    [-0.38, 1.47, CZ],
  ], 0.014);

  const columnsPart = kit.part('columns', carousel);
  const connects = kit.part('connects', carousel);
  const frits = kit.part('frits', carousel);
  const uv = kit.part('uv', carousel);
  const bedGeo = kit.own(new THREE.CylinderGeometry(0.052, 0.052, (BED_TOP - BED_BOTTOM) / BED_SEGMENTS, 18));
  // Every bed disc of all four columns is one instanced mesh, coloured per
  // instance; the material stays white so `instanceColor` is the colour.
  const bedMat = kit.clone(materials.resin);
  bedMat.color.set('#ffffff');
  const beds = new THREE.InstancedMesh(bedGeo, bedMat, COLUMNS * BED_SEGMENTS);
  beds.castShadow = true;
  columnsPart.add(beds);
  const m4 = new THREE.Matrix4();
  const grey = new THREE.Color('#56606a');
  const cellGeo = kit.own(new THREE.BoxGeometry(0.04, 0.035, 0.03));
  // Only the lead outlet (column 0) ever turns green, so it alone gets its own material.
  const leadCellMat = lamp(kit, SCENE_COLORS.rareEarth);
  const idleCellMat = kit.standard({ color: grey, roughness: 0.4 });

  for (let k = 0; k < COLUMNS; k++) {
    const a = (k * Math.PI) / 2;
    const x = Math.sin(a) * R;
    const z = Math.cos(a) * R;

    // Transparent column showing the packed bed. Segment 0 is the top: flow runs downward.
    cylinder(kit, columnsPart, glass, 0.06, 0.94, [x, 0.73, z], 20);
    for (let i = 0; i < BED_SEGMENTS; i++) {
      m4.makeTranslation(x, BED_TOP - ((i + 0.5) * (BED_TOP - BED_BOTTOM)) / BED_SEGMENTS, z);
      beds.setMatrixAt(k * BED_SEGMENTS + i, m4);
      beds.setColorAt(k * BED_SEGMENTS + i, FORMAT_RESIN.bead.color);
    }

    // Bed-support frits top and bottom.
    cylinder(kit, frits, gasket, 0.056, 0.012, [x, BED_TOP + 0.006, z], 18);
    cylinder(kit, frits, gasket, 0.056, 0.012, [x, BED_BOTTOM - 0.006, z], 18);

    // Inlet and outlet quick-connects with collars.
    for (const y of [1.235, 0.225]) {
      cylinder(kit, connects, stainless, 0.02, 0.05, [x, y, z], 12);
      cylinder(kit, connects, gasket, 0.026, 0.015, [x, y + (y > 1 ? -0.01 : 0.01), z], 12);
    }

    // UV flow cell on each outlet, facing out from the carousel.
    const out = Math.atan2(x, z);
    const cell = kit.mesh(k === 0 ? cellGeo : cellGeo.clone(), k === 0 ? leadCellMat : idleCellMat, uv);
    cell.position.set(x + Math.sin(out) * 0.075, 0.27, z + Math.cos(out) * 0.075);
    cell.rotation.y = out;
  }

  kit.rigid(carousel);
  kit.optimize();

  const loaded = new THREE.Color();
  const fresh = new THREE.Color();
  const tmp = new THREE.Color();
  const loadedTarget = RESIN_LOADED.clone();

  /** Colours a column's bed: segments above `front` are loaded, scaled by `intensity`. */
  const paint = (k: number, front: number, intensity: number) => {
    loaded.copy(fresh).lerp(loadedTarget, 0.85 * intensity);
    const edge = front * BED_SEGMENTS;
    for (let i = 0; i < BED_SEGMENTS; i++) {
      beds.setColorAt(k * BED_SEGMENTS + i, tmp.copy(fresh).lerp(loaded, clamp01(edge - i)));
    }
  };

  return {
    group: kit.group,
    parts: [
      { partId: 'carousel', object: carouselPart },
      { partId: 'columns', object: columnsPart },
      { partId: 'connects', object: connects },
      { partId: 'rfid', object: rfid },
      { partId: 'frits', object: frits },
      { partId: 'uv', object: uv },
    ],
    update(ctx) {
      const { snap, cassette } = ctx;
      const roadmap = cassette.status === 'no-binder-identified';
      const style = FORMAT_RESIN[cassette.format];
      fresh.copy(style.color);
      beds.visible = !roadmap;
      const flat = cassette.format === 'whole-cell';
      bedMat.roughness = style.roughness;
      if (bedMat.flatShading !== flat) {
        bedMat.flatShading = flat;
        bedMat.needsUpdate = true;
      }
      rfidMat.emissiveIntensity = roadmap ? 0 : 0.5;
      carousel.rotation.y = snap ? -(Math.PI / 2) * snap.carouselIndex : 0;

      const loading = snap?.stageId === 'load';
      // After Load the bed colour tracks the bound inventory (elution and regeneration clear it).
      const intensity = !snap ? 0 : loading ? 1 : clamp01(snap.bedLoad / 0.8);
      paint(0, snap ? snap.leadFront : 0, intensity);
      paint(1, snap ? snap.lagFront : 0, intensity);
      paint(2, 0, 0);
      paint(3, 0, 0);
      if (beds.instanceColor) beds.instanceColor.needsUpdate = true;

      const lit = !!snap && snap.breakthrough && (loading || snap.stageId === 'wash');
      leadCellMat.color.copy(lit ? loadedTarget : grey);
      leadCellMat.emissiveIntensity = lit ? 1.2 : 0;
    },
    dispose() {
      kit.dispose();
    },
  };
};
