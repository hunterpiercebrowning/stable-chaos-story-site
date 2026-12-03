import * as THREE from 'three';
import { MATERIAL_SPEC } from '../materials';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, gauge, Kit, pipe, setFill, setGauge, spin, tank } from './parts';

/**
 * M03 Clarify and guard. Solids accumulate in the lamella clarifier's cone
 * (`snap.settled`), the guard bed darkens segment by segment in flow order as
 * it loads (`snap.guard`), and the differential pressure gauge climbs with it.
 */

const PLATES = 9;
const GUARD_SEGMENTS = 10;

export const buildM03: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;
  const m4 = new THREE.Matrix4();

  // Lamella clarifier: a glass box of inclined plates over a settling cone.
  const lamella = kit.part('lamella');
  const CX = -0.17;
  const CZ = -0.15;
  box(kit, lamella, glass, [0.3, 0.5, 0.3], [CX, 0.92, CZ]);
  const plateGeo = kit.own(new THREE.BoxGeometry(0.28, 0.004, 0.36));
  const plates = new THREE.InstancedMesh(plateGeo, stainless, PLATES);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 3));
  for (let i = 0; i < PLATES; i++) {
    m4.compose(new THREE.Vector3(CX - 0.1 + i * 0.025, 0.92, CZ), q, new THREE.Vector3(0.9, 1, 0.8));
    plates.setMatrixAt(i, m4);
  }
  plates.castShadow = true;
  lamella.add(plates);
  const cone = kit.mesh(new THREE.CylinderGeometry(0.17, 0.03, 0.3, 4, 1, true), glass, lamella);
  cone.rotation.y = Math.PI / 4;
  cone.position.set(CX, 0.52, CZ);
  const sludgeGeo = kit.own(new THREE.ConeGeometry(0.15, 1, 4));
  sludgeGeo.rotateX(Math.PI);
  sludgeGeo.translate(0, 0.5, 0);
  const sludge = new THREE.Mesh(sludgeGeo, kit.standard({ color: '#5b5245', roughness: 1 }));
  sludge.rotation.y = Math.PI / 4;
  sludge.position.set(CX, 0.38, CZ);
  lamella.add(sludge);
  for (const dx of [-0.13, 0.13]) {
    for (const dz of [-0.13, 0.13]) box(kit, lamella, frame, [0.02, 0.4, 0.02], [CX + dx, 0.3, CZ + dz]);
  }

  // Crossflow filter cartridge stack.
  const crossflow = kit.part('crossflow');
  for (let i = 0; i < 4; i++) {
    const x = -0.28 + i * 0.075;
    cylinder(kit, crossflow, stainless, 0.028, 0.34, [x, 0.3, 0.3], 14);
    cylinder(kit, crossflow, gasket, 0.031, 0.02, [x, 0.13, 0.3], 14);
    cylinder(kit, crossflow, gasket, 0.031, 0.02, [x, 0.47, 0.3], 14);
  }
  box(kit, crossflow, frame, [0.3, 0.02, 0.06], [-0.17, 0.5, 0.3]);
  pipe(kit, crossflow, piping, [
    [-0.32, 0.55, 0.3],
    [-0.04, 0.55, 0.3],
    [0.02, 0.55, 0.3],
  ], 0.01);

  // Inline static mixer: a glass pipe with twisted elements.
  const mixer = kit.part('mixer');
  const mixPipe = cylinder(kit, mixer, glass, 0.03, 0.34, [0.05, 1.3, 0.2], 14);
  mixPipe.rotation.z = Math.PI / 2;
  const elements = new THREE.Group();
  elements.position.set(0.05, 1.3, 0.2);
  mixer.add(elements);
  for (let i = 0; i < 6; i++) {
    const el = box(kit, elements, stainless, [0.05, 0.05, 0.003], [-0.125 + i * 0.05, 0, 0]);
    el.rotation.x = (i % 2 ? 1 : -1) * Math.PI / 4;
    el.rotation.y = Math.PI / 2;
  }

  // Reagent dosing skid: two small tanks and a pump.
  const dosing = kit.part('dosing');
  tank(kit, dosing, accent, 0.05, 0.22, [-0.02, 1.36, -0.35]);
  tank(kit, dosing, accent, 0.05, 0.22, [0.1, 1.36, -0.35]);
  box(kit, dosing, frame, [0.26, 0.02, 0.14], [0.04, 1.35, -0.35]);
  const pumpHead = cylinder(kit, dosing, gasket, 0.03, 0.03, [0.04, 1.3, -0.22], 12);
  pumpHead.rotation.x = Math.PI / 2;
  pipe(kit, dosing, piping, [
    [0.04, 1.3, -0.2],
    [0.05, 1.3, 0.05],
    [0.05, 1.3, 0.17],
  ], 0.006);

  // Guard column with a visible packed bed, segmented so it darkens in flow order.
  const guard = kit.part('guard');
  const GX = 0.26;
  const GZ = -0.08;
  cylinder(kit, guard, glass, 0.085, 0.92, [GX, 0.62, GZ], 20);
  cylinder(kit, guard, stainless, 0.095, 0.05, [GX, 1.1, GZ], 20);
  cylinder(kit, guard, stainless, 0.095, 0.05, [GX, 0.14, GZ], 20);
  const segGeo = kit.own(new THREE.CylinderGeometry(0.078, 0.078, 0.07, 20));
  const bedFresh = new THREE.Color(MATERIAL_SPEC.resin.color).lerp(new THREE.Color('#d9d4c4'), 0.4);
  const bedSpent = new THREE.Color('#3b2f24');
  // One instanced bed, coloured per segment. Flow runs top to bottom: segment 0 is at the top.
  const segs = new THREE.InstancedMesh(segGeo, kit.standard({ color: '#ffffff', roughness: 0.9 }), GUARD_SEGMENTS);
  for (let i = 0; i < GUARD_SEGMENTS; i++) {
    m4.makeTranslation(GX, 0.99 - i * 0.075, GZ);
    segs.setMatrixAt(i, m4);
    segs.setColorAt(i, bedFresh);
  }
  guard.add(segs);
  const dp = gauge(kit, guard, 0.05, [GX, 1.26, GZ + 0.07]);
  pipe(kit, guard, piping, [
    [GX, 1.13, GZ],
    [GX, 1.2, GZ],
    [GX - 0.1, 1.2, GZ],
  ], 0.008);
  const tmp = new THREE.Color();

  kit.dynamic(sludge, pumpHead);
  kit.optimize();

  return {
    group: kit.group,
    parts: [
      { partId: 'lamella', object: lamella },
      { partId: 'crossflow', object: crossflow },
      { partId: 'mixer', object: mixer },
      { partId: 'dosing', object: dosing },
      { partId: 'guard', object: guard },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const settled = snap ? snap.settled : 0;
      setFill(sludge, 0.08 + 0.55 * settled);
      pumpHead.rotation.z = spin(time, snap?.stageId === 'clarify' ? 4 : 0.5, reducedMotion);

      // Each segment turns once the front reaches it, the front moving down the bed.
      const g = snap ? snap.guard : 0;
      for (let i = 0; i < GUARD_SEGMENTS; i++) {
        const local = clamp01(g * GUARD_SEGMENTS * 0.8 - i * 0.6);
        segs.setColorAt(i, tmp.copy(bedFresh).lerp(bedSpent, local * 0.85));
      }
      if (segs.instanceColor) segs.instanceColor.needsUpdate = true;
      setGauge(dp, 0.12 + 0.75 * g);
    },
    dispose() {
      kit.dispose();
    },
  };
};
