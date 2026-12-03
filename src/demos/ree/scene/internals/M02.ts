import * as THREE from 'three';
import { hash01 } from '../../sim/rng';
import type { InternalsFactory } from './types';
import { box, cylinder, impeller, Kit, lamp, liquid, pipe, setFill, spin, tank } from './parts';

/**
 * M02 Solubilization. Sparger bubbles rise through the bioreactor, the leach
 * impeller turns, the solid particle count falls as material dissolves
 * (`snap.leach`), and the pH probe lamps track the run. The `bypass` variant
 * leaves everything static and dim.
 */

const BUBBLES = 60;
const SOLIDS = 48;

export const buildM02: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;
  const m4 = new THREE.Matrix4();

  // Bioreactor with sparger and baffles.
  const bioreactor = kit.part('bioreactor');
  const BX = -0.2;
  const BZ = -0.12;
  tank(kit, bioreactor, glass, 0.16, 0.92, [BX, 0.1, BZ]);
  const brothMat = liquid(kit, '#8fa86a', 0.45);
  const brothGeo = kit.own(new THREE.CylinderGeometry(0.152, 0.152, 1, 24));
  brothGeo.translate(0, 0.5, 0);
  const broth = new THREE.Mesh(brothGeo, brothMat);
  broth.position.set(BX, 0.13, BZ);
  broth.scale.y = 0.72;
  bioreactor.add(broth);
  cylinder(kit, bioreactor, stainless, 0.165, 0.025, [BX, 1.03, BZ], 24);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const baffle = box(kit, bioreactor, stainless, [0.012, 0.7, 0.03], [BX + Math.cos(a) * 0.13, 0.52, BZ + Math.sin(a) * 0.13]);
    baffle.rotation.y = -a;
  }
  const sparger = kit.mesh(new THREE.TorusGeometry(0.08, 0.008, 8, 24), stainless, bioreactor);
  sparger.rotation.x = Math.PI / 2;
  sparger.position.set(BX, 0.17, BZ);
  pipe(kit, bioreactor, piping, [
    [BX - 0.2, 0.17, BZ],
    [BX - 0.08, 0.17, BZ],
  ], 0.006);
  const bubbleGeo = kit.own(new THREE.SphereGeometry(0.009, 6, 4));
  const bubbleMat = kit.standard({ color: '#eaf4f7', roughness: 0.1, transparent: true, opacity: 0.8 });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLES);
  bioreactor.add(bubbles);

  // Carbon-source dosing pump on the bioreactor lid.
  const dosing = kit.part('dosing');
  box(kit, dosing, accent, [0.12, 0.08, 0.1], [BX - 0.02, 1.2, BZ + 0.26]);
  cylinder(kit, dosing, frame, 0.03, 0.08, [BX + 0.08, 1.2, BZ + 0.26], 12).rotation.z = Math.PI / 2;
  const dosingHead = cylinder(kit, dosing, gasket, 0.035, 0.02, [BX - 0.02, 1.2, BZ + 0.32], 16);
  dosingHead.rotation.x = Math.PI / 2;
  pipe(kit, dosing, piping, [
    [BX - 0.02, 1.2, BZ + 0.22],
    [BX - 0.02, 1.2, BZ + 0.05],
    [BX - 0.02, 1.06, BZ + 0.05],
  ], 0.005);

  // Leach vessel with impeller.
  const leach = kit.part('leach');
  const LX = 0.2;
  const LZ = -0.05;
  tank(kit, leach, glass, 0.16, 0.72, [LX, 0.1, LZ]);
  const liquorMat = liquid(kit, '#a9a078', 0.4);
  const liquorGeo = kit.own(new THREE.CylinderGeometry(0.15, 0.15, 1, 24));
  liquorGeo.translate(0, 0.5, 0);
  const liquor = new THREE.Mesh(liquorGeo, liquorMat);
  liquor.position.set(LX, 0.13, LZ);
  liquor.scale.y = 0.55;
  leach.add(liquor);
  cylinder(kit, leach, stainless, 0.165, 0.025, [LX, 0.83, LZ], 24);
  cylinder(kit, leach, accent, 0.045, 0.1, [LX, 0.9, LZ], 12);
  const imp = impeller(kit, leach, stainless, 0.2, 0.6, [LX, 0.24, LZ]);
  const solidGeo = kit.own(new THREE.DodecahedronGeometry(0.011, 0));
  const solidMat = kit.standard({ color: '#6d6559', roughness: 0.95 });
  const solids = new THREE.InstancedMesh(solidGeo, solidMat, SOLIDS);
  leach.add(solids);

  // Heat exchanger coil inside the leach vessel.
  const hx = kit.part('hx');
  const coil: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    const a = u * Math.PI * 2 * 6;
    coil.push(new THREE.Vector3(LX + Math.cos(a) * 0.125, 0.2 + u * 0.4, LZ + Math.sin(a) * 0.125));
  }
  kit.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 240, 0.006, 8), piping, hx);
  pipe(kit, hx, piping, [
    [LX + 0.125, 0.6, LZ],
    [LX + 0.2, 0.62, LZ],
    [LX + 0.2, 0.95, LZ],
  ], 0.008);

  // pH probe array: three probes through the lid, each with a status lamp.
  const ph = kit.part('ph');
  // One lamp material for the array: the three probes pulse together.
  const probeLamp = lamp(kit, '#1d9e75');
  for (let i = 0; i < 3; i++) {
    const x = LX - 0.07 + i * 0.07;
    const z = LZ + 0.09;
    cylinder(kit, ph, glass, 0.007, 0.5, [x, 0.6, z], 8);
    cylinder(kit, ph, gasket, 0.011, 0.08, [x, 0.88, z], 8);
    cylinder(kit, ph, probeLamp, 0.008, 0.01, [x, 0.925, z], 8);
  }

  kit.dynamic(dosingHead, liquor);
  kit.optimize();

  return {
    group: kit.group,
    parts: [
      { partId: 'bioreactor', object: bioreactor },
      { partId: 'dosing', object: dosing },
      { partId: 'leach', object: leach },
      { partId: 'hx', object: hx },
      { partId: 'ph', object: ph },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const bypass = ctx.variantId === 'bypass';
      const leaching = snap ? snap.stageId === 'leach' : false;
      const motion = bypass ? 0 : leaching ? 1 : 0.3;

      imp.rotation.y = spin(time, 6 * motion, reducedMotion);
      dosingHead.rotation.z = spin(time, 2 * motion, reducedMotion);
      brothMat.opacity = bypass ? 0.12 : 0.45;
      liquorMat.opacity = bypass ? 0.1 : 0.4;

      // Bubbles: each rises on its own phase; none when bypassed.
      const nBubbles = bypass ? 0 : leaching ? BUBBLES : 18;
      for (let i = 0; i < BUBBLES; i++) {
        const h = hash01(i + 3);
        const u = reducedMotion ? h : (time * (0.35 + 0.25 * hash01(i + 7)) + h) % 1;
        const a = hash01(i + 19) * Math.PI * 2;
        const r = 0.08 + 0.02 * Math.sin(u * 12 + i);
        const s = i < nBubbles ? 1 : 0;
        m4.makeScale(s, s, s);
        m4.setPosition(BX + Math.cos(a) * r, 0.18 + u * 0.66, BZ + Math.sin(a) * r);
        bubbles.setMatrixAt(i, m4);
      }
      bubbles.instanceMatrix.needsUpdate = true;

      // Solids dissolve with leach progress.
      const remaining = bypass ? 0 : snap ? 1 - snap.leach : 1;
      const nSolids = Math.round(SOLIDS * remaining);
      for (let i = 0; i < SOLIDS; i++) {
        const a = hash01(i + 71) * Math.PI * 2 + (reducedMotion ? 0 : time * motion * 1.5);
        const r = 0.03 + 0.1 * hash01(i + 131);
        const y = 0.15 + 0.35 * hash01(i + 177);
        const s = i < nSolids ? 1 : 0;
        m4.makeScale(s, s, s);
        m4.setPosition(LX + Math.cos(a) * r, y, LZ + Math.sin(a) * r);
        solids.setMatrixAt(i, m4);
      }
      solids.instanceMatrix.needsUpdate = true;

      setFill(liquor, bypass ? 0.3 : 0.55);
      probeLamp.emissiveIntensity = bypass ? 0 : leaching ? 0.6 + 0.4 * Math.sin(time * 3) * (reducedMotion ? 0 : 1) : 0.25;
    },
    dispose() {
      kit.dispose();
    },
  };
};
