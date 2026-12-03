import * as THREE from 'three';
import { hash01 } from '../../sim/rng';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, Kit, liquid, numberAtlas, pipe, setFill, spin, tank } from './parts';

/**
 * M01 Intake and prep. Material falls through the hopper, the crushing rolls
 * counter-rotate, the slurry impeller turns, and the autosampler carousel
 * indexes one position while a vial fills (driven by `snap.intake`).
 */

const VIALS = 10;
const GRAINS = 36;

export const buildM01: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, frame, piping, gasket, accent } = materials;
  const smooth = (x: number) => x * x * (3 - 2 * x);

  // Feed hopper with sight glass: an inverted cone on a short collar.
  const hopper = kit.part('hopper');
  const cone = kit.mesh(new THREE.CylinderGeometry(0.2, 0.05, 0.32, 20, 1, true), kit.clone(stainless), hopper);
  (cone.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  cone.position.set(-0.18, 1.34, -0.1);
  cylinder(kit, hopper, stainless, 0.205, 0.05, [-0.18, 1.52, -0.1], 20);
  const sight = kit.mesh(new THREE.BoxGeometry(0.07, 0.18, 0.01), glass, hopper);
  sight.position.set(-0.18, 1.36, 0.02);
  sight.rotation.x = -0.4;
  // Falling grains, instanced; positions come from time alone.
  const grainGeo = kit.own(new THREE.IcosahedronGeometry(0.012, 0));
  const grainMat = kit.standard({ color: '#8a8378', roughness: 0.9 });
  const grains = new THREE.InstancedMesh(grainGeo, grainMat, GRAINS);
  hopper.add(grains);
  const m4 = new THREE.Matrix4();

  // Rotary airlock valve under the hopper.
  const airlock = kit.part('airlock');
  const alBody = box(kit, airlock, accent, [0.12, 0.09, 0.12], [-0.18, 1.12, -0.1]);
  alBody.castShadow = true;
  const rotor = new THREE.Group();
  rotor.position.set(-0.18, 1.12, 0.0);
  airlock.add(rotor);
  for (let i = 0; i < 6; i++) {
    const vane = box(kit, rotor, stainless, [0.004, 0.08, 0.02], [0, 0, 0]);
    vane.rotation.z = (i / 6) * Math.PI;
  }

  // Paired crushing rolls, counter-rotating about Z.
  const rolls = kit.part('rolls');
  box(kit, rolls, frame, [0.26, 0.14, 0.02], [-0.18, 0.96, 0.05]);
  box(kit, rolls, frame, [0.26, 0.14, 0.02], [-0.18, 0.96, -0.25]);
  const rollGeo = kit.own(new THREE.CylinderGeometry(0.05, 0.05, 0.28, 16));
  rollGeo.rotateX(Math.PI / 2);
  const rollL = new THREE.Mesh(rollGeo, gasket);
  const rollR = new THREE.Mesh(rollGeo, gasket);
  rollL.position.set(-0.235, 0.96, -0.1);
  rollR.position.set(-0.125, 0.96, -0.1);
  // Ribs so the rotation reads.
  for (const r of [rollL, rollR]) {
    for (let i = 0; i < 6; i++) {
      const rib = box(kit, r, stainless, [0.012, 0.012, 0.28], [0, 0, 0]);
      const a = (i / 6) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0);
    }
    r.castShadow = true;
    rolls.add(r);
  }

  // Screw conveyor from the rolls to the slurry vessel.
  const screw = kit.part('screw');
  const trough = kit.mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 16, 1, true, 0, Math.PI), glass, screw);
  trough.rotation.z = Math.PI / 2;
  trough.position.set(0.02, 0.8, -0.1);
  const flight = new THREE.Group();
  flight.position.set(0.02, 0.8, -0.1);
  screw.add(flight);
  cylinder(kit, flight, stainless, 0.008, 0.5, [0, 0, 0], 8).rotation.z = Math.PI / 2;
  const helixPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 96; i++) {
    const u = i / 96;
    const a = u * Math.PI * 2 * 8;
    helixPts.push(new THREE.Vector3(-0.24 + u * 0.48, Math.cos(a) * 0.032, Math.sin(a) * 0.032));
  }
  kit.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 192, 0.005, 6), stainless, flight);
  cylinder(kit, screw, accent, 0.03, 0.08, [-0.27, 0.8, -0.1], 12).rotation.z = Math.PI / 2;

  // Slurry vessel with pitched-blade impeller (glass so the impeller shows).
  const slurry = kit.part('slurry');
  tank(kit, slurry, glass, 0.15, 0.52, [0.24, 0.1, -0.1]);
  const slurryFillGeo = kit.own(new THREE.CylinderGeometry(0.142, 0.142, 1, 24));
  slurryFillGeo.translate(0, 0.5, 0);
  const slurryFill = new THREE.Mesh(slurryFillGeo, liquid(kit, '#7b6f5c', 0.55));
  slurryFill.position.set(0.24, 0.13, -0.1);
  slurry.add(slurryFill);
  cylinder(kit, slurry, stainless, 0.155, 0.02, [0.24, 0.63, -0.1], 24);
  cylinder(kit, slurry, accent, 0.04, 0.08, [0.24, 0.68, -0.1], 12);
  const imp = new THREE.Group();
  imp.position.set(0.24, 0.24, -0.1);
  slurry.add(imp);
  cylinder(kit, imp, stainless, 0.007, 0.42, [0, 0.21, 0], 8);
  for (let i = 0; i < 4; i++) {
    const blade = box(kit, imp, stainless, [0.09, 0.005, 0.03], [0, 0, 0]);
    const a = (i / 4) * Math.PI * 2;
    blade.position.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05);
    blade.rotation.y = -a;
    blade.rotation.x = Math.PI / 4;
  }
  cylinder(kit, slurry, frame, 0.1, 0.04, [0.24, 0.08, -0.1], 20);
  pipe(kit, slurry, piping, [
    [0.24, 0.75, -0.1],
    [0.24, 0.8, -0.1],
    [0.2, 0.8, -0.1],
  ], 0.01);

  // Autosampler carousel with numbered vials; one station vial fills.
  const sampler = kit.part('sampler');
  const carousel = new THREE.Group();
  carousel.position.set(-0.12, 0.12, 0.32);
  sampler.add(carousel);
  cylinder(kit, sampler, frame, 0.02, 0.1, [-0.12, 0.12, 0.32], 12);
  cylinder(kit, carousel, accent, 0.2, 0.02, [0, 0.05, 0], 32);
  const vialGeo = kit.own(new THREE.CylinderGeometry(0.014, 0.014, 0.08, 10));
  const vials = new THREE.InstancedMesh(vialGeo, glass, VIALS);
  const atlas = numberAtlas(kit, VIALS);
  for (let i = 0; i < VIALS; i++) {
    const a = (i / VIALS) * Math.PI * 2;
    m4.makeTranslation(Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16);
    vials.setMatrixAt(i, m4);
    const label = kit.mesh(atlas.plane(i + 1, 0.022), atlas.material, carousel);
    label.castShadow = false;
    label.position.set(Math.cos(a) * 0.19, 0.075, Math.sin(a) * 0.19);
    label.rotation.x = -Math.PI / 2;
    label.rotation.z = -a - Math.PI / 2;
  }
  carousel.add(vials);
  const stationFillGeo = kit.own(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10));
  stationFillGeo.translate(0, 0.035, 0);
  const stationFill = new THREE.Mesh(stationFillGeo, liquid(kit, '#7b6f5c', 0.85));
  // The fill station sits at the front of the carousel (angle 90°, toward +Z).
  stationFill.position.set(-0.12, 0.12 + 0.065, 0.32 + 0.16);
  sampler.add(stationFill);
  pipe(kit, sampler, piping, [
    [0.12, 0.22, -0.1],
    [0.12, 0.3, 0.3],
    [-0.12, 0.32, 0.48],
    [-0.12, 0.25, 0.48],
  ], 0.005);

  kit.rigid(rotor);
  kit.rigid(rollL);
  kit.rigid(rollR);
  kit.rigid(flight);
  kit.rigid(imp);
  kit.rigid(carousel);
  kit.dynamic(slurryFill, stationFill);
  kit.optimize();

  const stepAngle = (Math.PI * 2) / VIALS;

  return {
    group: kit.group,
    parts: [
      { partId: 'hopper', object: hopper },
      { partId: 'airlock', object: airlock },
      { partId: 'rolls', object: rolls },
      { partId: 'screw', object: screw },
      { partId: 'slurry', object: slurry },
      { partId: 'sampler', object: sampler },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const running = snap !== null && !snap.finished;
      const rate = running ? 1 : 0.25;
      rollL.rotation.z = spin(time, 3 * rate, reducedMotion);
      rollR.rotation.z = -spin(time, 3 * rate, reducedMotion);
      rotor.rotation.z = spin(time, 1.2 * rate, reducedMotion);
      flight.rotation.x = spin(time, 4 * rate, reducedMotion);
      imp.rotation.y = spin(time, 5 * rate, reducedMotion);

      // Grains fall while intake is working; a light trickle at idle.
      const intake = snap ? snap.intake : 0;
      const active = snap ? (intake < 1 ? GRAINS : 6) : 10;
      for (let i = 0; i < GRAINS; i++) {
        const h = hash01(i + 11);
        const u = reducedMotion ? h : (time * 0.6 + h) % 1;
        const r = 0.13 * (1 - u) * hash01(i + 97);
        const a = hash01(i + 53) * Math.PI * 2;
        const s = i < active ? 1 : 0;
        m4.makeScale(s, s, s);
        m4.setPosition(-0.18 + Math.cos(a) * r, 1.48 - u * 0.36, -0.1 + Math.sin(a) * r);
        grains.setMatrixAt(i, m4);
      }
      grains.instanceMatrix.needsUpdate = true;

      setFill(slurryFill, 0.25 + 0.5 * (snap ? Math.min(1, intake * 1.2) : 0.3));
      // Index one position over the first 30% of intake, then fill the station vial.
      const index = snap ? smooth(clamp01(intake / 0.3)) : 0;
      carousel.rotation.y = -index * stepAngle;
      setFill(stationFill, snap ? clamp01((intake - 0.3) / 0.7) : 0);
    },
    dispose() {
      kit.dispose();
    },
  };
};
