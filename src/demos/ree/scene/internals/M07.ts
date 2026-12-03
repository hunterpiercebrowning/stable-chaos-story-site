import * as THREE from 'three';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, impeller, Kit, liquid, pipe, setFill, spin, tank } from './parts';

/**
 * M07 Product finish. Haze forms in the precipitation vessel (`snap.haze`),
 * the filter cake builds, the rotary calciner turns with its heated zone
 * glowing (`snap.glow`), and the product canister fills with oxide powder
 * (`snap.oxide`). The `solution` variant ships purified solution, so the
 * calciner stays idle and cold.
 */

export const buildM07: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;

  // Stirred precipitation vessel with haze.
  const vessel = kit.part('vessel');
  const VX = -0.24;
  const VZ = -0.1;
  tank(kit, vessel, glass, 0.14, 0.6, [VX, 0.7, VZ]);
  const liquorGeo = kit.own(new THREE.CylinderGeometry(0.132, 0.132, 0.4, 24));
  const liquor = new THREE.Mesh(liquorGeo, liquid(kit, '#b7b2e8', 0.3));
  liquor.position.set(VX, 0.94, VZ);
  vessel.add(liquor);
  const hazeMat = kit.standard({ color: '#f1efe8', roughness: 1, transparent: true, opacity: 0, depthWrite: false });
  const haze = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.128, 0.128, 0.38, 24)), hazeMat);
  haze.position.set(VX, 0.94, VZ);
  vessel.add(haze);
  cylinder(kit, vessel, stainless, 0.145, 0.025, [VX, 1.31, VZ], 24);
  cylinder(kit, vessel, accent, 0.04, 0.08, [VX, 1.37, VZ], 12);
  const imp = impeller(kit, vessel, stainless, 0.16, 0.5, [VX, 0.82, VZ]);
  for (const dx of [-0.1, 0.1]) box(kit, vessel, frame, [0.02, 0.62, 0.02], [VX + dx, 0.39, VZ + 0.1]);

  // Filter with a building cake.
  const filter = kit.part('filter');
  box(kit, filter, stainless, [0.3, 0.04, 0.26], [-0.2, 0.3, 0.3]);
  box(kit, filter, gasket, [0.28, 0.01, 0.24], [-0.2, 0.325, 0.3]);
  const cakeGeo = kit.own(new THREE.BoxGeometry(0.26, 0.06, 0.22));
  cakeGeo.translate(0, 0.03, 0);
  const cake = new THREE.Mesh(cakeGeo, kit.standard({ color: '#ddd8f2', roughness: 1 }));
  cake.position.set(-0.2, 0.33, 0.3);
  filter.add(cake);
  for (const dx of [-0.13, 0.13]) box(kit, filter, frame, [0.02, 0.2, 0.02], [-0.2 + dx, 0.18, 0.3]);
  pipe(kit, filter, piping, [
    [VX, 0.7, VZ],
    [VX, 0.55, VZ + 0.2],
    [-0.2, 0.45, 0.3],
    [-0.2, 0.36, 0.3],
  ], 0.01);

  // Small rotary calciner with a visible heated zone.
  const calciner = kit.part('calciner');
  const CY = 0.95;
  const CZ = 0.2;
  const drum = new THREE.Group();
  drum.position.set(0.12, CY, CZ);
  drum.rotation.z = -0.08;
  calciner.add(drum);
  const shell = kit.mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 20), stainless, drum);
  shell.rotation.z = Math.PI / 2;
  for (const x of [-0.2, 0.2]) {
    const ring = kit.mesh(new THREE.TorusGeometry(0.08, 0.01, 8, 24), gasket, drum);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = x;
  }
  // Ribs so rotation reads.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    box(kit, drum, frame, [0.46, 0.008, 0.008], [0, Math.cos(a) * 0.077, Math.sin(a) * 0.077]);
  }
  const heatMat = kit.standard({ color: '#5a4a40', emissive: '#ff6a1a', emissiveIntensity: 0, roughness: 0.5 });
  // The heated zone is a fixed muffle around the drum's middle.
  const muffle = kit.mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 20, 1, true), heatMat, calciner);
  (muffle.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  muffle.rotation.z = Math.PI / 2 - 0.08;
  muffle.position.set(0.12, CY, CZ);
  for (const x of [-0.08, 0.32]) box(kit, calciner, frame, [0.03, CY - 0.12, 0.12], [x, (CY - 0.12) / 2 + 0.07, CZ]);
  box(kit, calciner, accent, [0.12, 0.1, 0.12], [0.36, CY - 0.02, CZ]);

  // Product canister station.
  const canister = kit.part('canister');
  const KX = 0.3;
  const KZ = 0.28;
  cylinder(kit, canister, glass, 0.075, 0.28, [KX, 0.3, KZ], 20);
  cylinder(kit, canister, stainless, 0.08, 0.02, [KX, 0.15, KZ], 20);
  cylinder(kit, canister, gasket, 0.078, 0.03, [KX, 0.455, KZ], 20);
  const powderGeo = kit.own(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 20));
  powderGeo.translate(0, 0.13, 0);
  const powder = new THREE.Mesh(powderGeo, kit.standard({ color: '#efeadf', roughness: 1 }));
  powder.position.set(KX, 0.165, KZ);
  canister.add(powder);
  pipe(kit, canister, piping, [
    [0.36, CY - 0.08, CZ],
    [0.36, 0.6, CZ + 0.05],
    [KX, 0.5, KZ],
  ], 0.012);
  box(kit, canister, frame, [0.22, 0.03, 0.22], [KX, 0.12, KZ]);

  kit.rigid(drum);
  kit.dynamic(cake, powder);
  kit.optimize();

  return {
    group: kit.group,
    parts: [
      { partId: 'vessel', object: vessel },
      { partId: 'filter', object: filter },
      { partId: 'calciner', object: calciner },
      { partId: 'canister', object: canister },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const solution = ctx.variantId === 'solution';
      const finishing = snap?.stageId === 'finish';
      const h = snap ? snap.haze : 0;
      const glow = snap && !solution ? snap.glow : 0;
      const oxide = snap && !solution ? snap.oxide : 0;
      imp.rotation.y = spin(time, finishing ? 5 : 0.4, reducedMotion);
      hazeMat.opacity = solution ? 0 : 0.75 * h;
      setFill(cake, solution ? 0 : clamp01(h * 0.4 + glow * 0.6));
      drum.rotation.x = solution ? 0 : spin(time, finishing ? 1.6 : 0.2, reducedMotion);
      heatMat.emissiveIntensity = 2.2 * glow * (oxide < 1 || finishing ? 1 : 0.3);
      setFill(powder, oxide);
    },
    dispose() {
      kit.dispose();
    },
  };
};
