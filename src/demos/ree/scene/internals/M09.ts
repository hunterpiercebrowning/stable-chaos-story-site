import * as THREE from 'three';
import { SCENE_COLORS } from '../materials';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, gauge, Kit, lamp, liquid, pipe, setGauge, tank } from './parts';

/**
 * M09 Raffinate loop. The three-way routing valve swings toward the second
 * pass when that loop runs, the membrane stack (nanofiltration plates or an
 * electrodialysis cell, by variant) lights its permeate and retentate split
 * while reagent is recovered, and the discharge meter tracks the raffinate
 * stage. The `none` variant carries no recovery hardware, so nothing lights.
 */

const PLATES = 12;

export const buildM09: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;
  const m4 = new THREE.Matrix4();

  // Assay flow cell on the incoming raffinate.
  const assay = kit.part('assay');
  const assayLamp = lamp(kit, SCENE_COLORS.impurity);
  box(kit, assay, stainless, [0.09, 0.07, 0.07], [-0.3, 0.5, 0.25]);
  box(kit, assay, assayLamp, [0.03, 0.03, 0.072], [-0.3, 0.5, 0.25]);
  pipe(kit, assay, piping, [
    [-0.4, 0.3, 0.25],
    [-0.3, 0.3, 0.25],
    [-0.3, 0.46, 0.25],
  ], 0.011);

  // Membrane stack: nanofiltration plates or an electrodialysis cell.
  const membrane = kit.part('membrane');
  box(kit, membrane, frame, [0.3, 0.02, 0.3], [0.02, 0.6, -0.12]);
  const nf = new THREE.Group();
  membrane.add(nf);
  const plateGeo = kit.own(new THREE.BoxGeometry(0.22, 0.012, 0.22));
  const plates = new THREE.InstancedMesh(plateGeo, stainless, PLATES);
  for (let i = 0; i < PLATES; i++) {
    m4.makeTranslation(0.02, 0.63 + i * 0.022, -0.12);
    plates.setMatrixAt(i, m4);
  }
  plates.castShadow = true;
  nf.add(plates);
  const nfCore = new THREE.Mesh(kit.own(new THREE.BoxGeometry(0.2, 0.26, 0.2)), liquid(kit, SCENE_COLORS.water, 0));
  nfCore.position.set(0.02, 0.75, -0.12);
  nf.add(nfCore);
  for (const dx of [-0.12, 0.12]) {
    for (const dz of [-0.12, 0.12]) cylinder(kit, nf, gasket, 0.008, 0.3, [0.02 + dx, 0.76, -0.12 + dz], 8);
  }
  const ed = new THREE.Group();
  membrane.add(ed);
  box(kit, ed, accent, [0.24, 0.28, 0.2], [0.02, 0.75, -0.12]);
  const edMats = [lamp(kit, SCENE_COLORS.reagent), lamp(kit, SCENE_COLORS.water)];
  for (let i = 0; i < 7; i++) {
    box(kit, ed, edMats[i % 2], [0.012, 0.24, 0.21], [-0.08 + i * 0.033, 0.75, -0.12]);
  }
  // Permeate and retentate outlets.
  const permeateMat = lamp(kit, SCENE_COLORS.water);
  const retentateMat = lamp(kit, SCENE_COLORS.reagent);
  cylinder(kit, membrane, permeateMat, 0.014, 0.16, [0.2, 0.7, -0.05], 12).rotation.z = Math.PI / 2;
  cylinder(kit, membrane, retentateMat, 0.014, 0.16, [0.2, 0.82, -0.19], 12).rotation.z = Math.PI / 2;

  // Reagent hold tank.
  const hold = kit.part('hold');
  tank(kit, hold, glass, 0.09, 0.5, [0.3, 0.95, -0.35]);
  const holdFill = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.085, 0.085, 1, 18)), liquid(kit, SCENE_COLORS.reagent, 0.5));
  holdFill.geometry.translate(0, 0.5, 0);
  holdFill.position.set(0.3, 0.98, -0.35);
  hold.add(holdFill);
  cylinder(kit, hold, stainless, 0.093, 0.02, [0.3, 1.46, -0.35], 18);
  pipe(kit, hold, piping, [
    [0.28, 0.82, -0.19],
    [0.3, 0.9, -0.3],
    [0.3, 1.0, -0.35],
  ], 0.008);

  // Three-way routing valve.
  const valve = kit.part('valve');
  const VX = -0.22;
  const VY = 1.05;
  cylinder(kit, valve, stainless, 0.05, 0.11, [VX, VY, 0.1], 16);
  cylinder(kit, valve, piping, 0.02, 0.36, [VX, VY, 0.1], 12).rotation.z = Math.PI / 2;
  cylinder(kit, valve, piping, 0.02, 0.5, [VX, VY - 0.3, 0.1], 12);
  const handle = new THREE.Group();
  handle.position.set(VX, VY + 0.07, 0.1);
  valve.add(handle);
  box(kit, handle, gasket, [0.014, 0.04, 0.014], [0, 0.02, 0]);
  box(kit, handle, accent, [0.16, 0.014, 0.024], [0.06, 0.04, 0]);
  pipe(kit, valve, piping, [
    [-0.3, 0.54, 0.25],
    [VX, 0.6, 0.1],
    [VX, 0.8, 0.1],
  ], 0.011);

  // Discharge meter.
  const meter = kit.part('meter');
  cylinder(kit, meter, stainless, 0.035, 0.12, [0.05, 1.05, 0.1], 14).rotation.z = Math.PI / 2;
  const dial = gauge(kit, meter, 0.045, [0.05, 1.12, 0.16]);
  pipe(kit, meter, piping, [
    [VX + 0.18, VY, 0.1],
    [-0.01, VY, 0.1],
  ], 0.012);
  pipe(kit, meter, piping, [
    [0.11, VY, 0.1],
    [0.3, VY, 0.1],
    [0.4, VY - 0.1, 0.1],
  ], 0.012);

  kit.rigid(nf);
  kit.rigid(ed);
  kit.rigid(handle);
  kit.dynamic(holdFill);
  kit.optimize();

  return {
    group: kit.group,
    parts: [
      { partId: 'assay', object: assay },
      { partId: 'membrane', object: membrane },
      { partId: 'hold', object: hold },
      { partId: 'valve', object: valve },
      { partId: 'meter', object: meter },
    ],
    update(ctx) {
      const { snap, variantId, loops } = ctx;
      const hasRecovery = variantId !== 'none';
      nf.visible = variantId === 'nanofiltration';
      ed.visible = variantId === 'electrodialysis';
      const raffinate = snap ? snap.raffinate : 0;
      const inStage = snap?.stageId === 'raffinate';
      const recovering = hasRecovery && loops.includes('reagent-recovery');
      const split = recovering ? (inStage ? 1 : 0.35) : 0;

      permeateMat.emissiveIntensity = split;
      retentateMat.emissiveIntensity = split;
      (nfCore.material as THREE.MeshStandardMaterial).opacity = 0.35 * split;
      edMats.forEach((m) => (m.emissiveIntensity = 0.7 * split));
      assayLamp.emissiveIntensity = inStage ? 0.9 : 0;
      holdFill.scale.y = Math.max(0.001, 0.3 + (recovering ? 0.4 * clamp01(snap ? snap.t / snap.total : 0) : 0)) * 0.44;

      // The valve swings to second pass while that loop runs; otherwise it
      // points to discharge once the raffinate stage has assayed the stream.
      const secondPass = loops.includes('second-pass');
      handle.rotation.y = secondPass ? Math.PI / 2 : inStage ? -Math.PI / 4 * clamp01(raffinate * 2) : 0;
      setGauge(dial, inStage ? 0.2 + 0.6 * raffinate : secondPass ? 0.1 : 0);
    },
    dispose() {
      kit.dispose();
    },
  };
};
