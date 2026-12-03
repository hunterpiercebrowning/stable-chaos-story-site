import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SCENE_COLORS } from '../materials';
import type { InternalsFactory } from './types';
import { box, clamp01, cylinder, Kit, lamp, liquid, numberAtlas, pipe, tank } from './parts';

/**
 * M06 Fractionation. Coloured bands separate down the elution column as the
 * gradient runs (`snap.elute`); the chilled collector carousel indexes at
 * each cut (`snap.cutsDone`) and its numbered receivers fill. The collector
 * shows `ctx.receivers` receivers: the cut count, or one for a single-target
 * cassette.
 */

const MAX_RECEIVERS = 6;
const COL_TOP = 1.3;
const COL_BOTTOM = 0.62;

export const buildM06: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, frame, gasket } = materials;
  const m4 = new THREE.Matrix4();

  // Three reagent reservoirs along the back.
  const reservoirs = kit.part('reservoirs');
  const reagentTints = ['#d9b27a', '#c99a5a', '#b98545'];
  const reagentFills = new THREE.InstancedMesh(
    kit.own(new THREE.CylinderGeometry(0.055, 0.055, 0.3, 16)),
    liquid(kit, '#ffffff', 0.6),
    3,
  );
  reservoirs.add(reagentFills);
  for (let i = 0; i < 3; i++) {
    const x = -0.27 + i * 0.14;
    tank(kit, reservoirs, glass, 0.06, 0.42, [x, 1.08, -0.4]);
    m4.makeTranslation(x, 1.26, -0.4);
    reagentFills.setMatrixAt(i, m4);
    reagentFills.setColorAt(i, new THREE.Color(reagentTints[i]));
    cylinder(kit, reservoirs, stainless, 0.063, 0.02, [x, 1.51, -0.4], 16);
  }
  box(kit, reservoirs, frame, [0.44, 0.02, 0.16], [-0.13, 1.07, -0.4]);

  // Gradient proportioning valve: a block fed by the three reservoirs.
  const gradientValve = kit.part('gradient-valve');
  box(kit, gradientValve, stainless, [0.12, 0.07, 0.07], [-0.13, 0.95, -0.25]);
  // The three step lamps are one instanced mesh: the active step is lit by its instance colour.
  const lampGeo = kit.own(new THREE.CylinderGeometry(0.008, 0.008, 0.01, 8));
  lampGeo.rotateX(Math.PI / 2);
  const valveLamps = new THREE.InstancedMesh(lampGeo, kit.standard({ color: '#ffffff', roughness: 0.4 }), 3);
  gradientValve.add(valveLamps);
  const lampOn = new THREE.Color(SCENE_COLORS.reagent).multiplyScalar(1.6);
  const lampOff = new THREE.Color('#3a3530');
  for (let i = 0; i < 3; i++) {
    const x = -0.27 + i * 0.14;
    pipe(kit, gradientValve, piping, [
      [x, 1.08, -0.4],
      [x, 1.0, -0.36],
      [-0.17 + i * 0.04, 0.98, -0.27],
    ], 0.006);
    m4.makeTranslation(-0.17 + i * 0.04, 0.99, -0.215);
    valveLamps.setMatrixAt(i, m4);
    valveLamps.setColorAt(i, lampOff);
  }
  pipe(kit, gradientValve, piping, [
    [-0.13, 0.95, -0.21],
    [-0.13, 1.38, -0.1],
    [0.0, 1.38, -0.05],
    [0.0, COL_TOP + 0.04, -0.05],
  ], 0.008);

  // Elution column with separating bands.
  const column = kit.part('column');
  cylinder(kit, column, glass, 0.055, COL_TOP - COL_BOTTOM + 0.04, [0, (COL_TOP + COL_BOTTOM) / 2, -0.05], 20);
  cylinder(kit, column, stainless, 0.062, 0.03, [0, COL_TOP + 0.02, -0.05], 20);
  cylinder(kit, column, stainless, 0.062, 0.03, [0, COL_BOTTOM - 0.02, -0.05], 20);
  const bedGeo = kit.own(new THREE.CylinderGeometry(0.048, 0.048, COL_TOP - COL_BOTTOM, 18));
  const bed = new THREE.Mesh(bedGeo, kit.clone(materials.resin));
  bed.position.set(0, (COL_TOP + COL_BOTTOM) / 2, -0.05);
  column.add(bed);
  const bandGeo = kit.own(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 18));
  const bandColors = [SCENE_COLORS.rareEarth, '#3f8f86', '#5d83b8', SCENE_COLORS.product, '#9a6fc4', '#6ca36a'];
  const bands = new THREE.InstancedMesh(bandGeo, kit.standard({ color: '#ffffff', roughness: 0.6 }), MAX_RECEIVERS);
  for (let j = 0; j < MAX_RECEIVERS; j++) bands.setColorAt(j, new THREE.Color(bandColors[j]));
  column.add(bands);

  // Inline UV-vis flow cell under the column.
  const uvvis = kit.part('uvvis');
  const uvMat = lamp(kit, SCENE_COLORS.product);
  box(kit, uvvis, stainless, [0.07, 0.05, 0.05], [0, 0.53, -0.05]);
  box(kit, uvvis, uvMat, [0.02, 0.02, 0.052], [0, 0.53, -0.05]);

  // Fraction diverter.
  const diverter = kit.part('diverter');
  cylinder(kit, diverter, stainless, 0.03, 0.06, [0, 0.44, -0.05], 14);
  const nozzle = new THREE.Group();
  nozzle.position.set(0, 0.42, -0.05);
  diverter.add(nozzle);
  pipe(kit, nozzle, piping, [
    [0, 0, 0],
    [0, -0.02, 0.1],
    [0, -0.08, 0.22],
  ], 0.007);

  // Chilled fraction collector carousel with numbered receivers.
  const collector = kit.part('collector');
  const CCX = 0;
  const CCZ = 0.25;
  cylinder(kit, collector, frame, 0.025, 0.14, [CCX, 0.13, CCZ], 12);
  const tray = kit.rigid(new THREE.Group());
  tray.position.set(CCX, 0.22, CCZ);
  collector.add(tray);
  cylinder(kit, tray, kit.standard({ color: '#cfe3ee', roughness: 0.35, metalness: 0.4 }), 0.2, 0.03, [0, 0, 0], 36);
  const tubeGeo = kit.own(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 14));
  const tubes = new THREE.InstancedMesh(tubeGeo, glass, MAX_RECEIVERS);
  tray.add(tubes);
  const fillGeo = kit.own(new THREE.CylinderGeometry(0.025, 0.025, 0.11, 14));
  fillGeo.translate(0, 0.055, 0);
  // Receiver fills: one instanced mesh, each instance scaled to its fill level.
  const fills = new THREE.InstancedMesh(fillGeo, liquid(kit, '#ffffff', 0.85), MAX_RECEIVERS);
  for (let j = 0; j < MAX_RECEIVERS; j++) fills.setColorAt(j, new THREE.Color(bandColors[j]));
  tray.add(fills);
  // Receiver number labels: one merged mesh over a number atlas, rebuilt when the count changes.
  const atlas = numberAtlas(kit, MAX_RECEIVERS);
  const labels = new THREE.Mesh(new THREE.BufferGeometry(), atlas.material);
  tray.add(labels);
  box(kit, collector, gasket, [0.06, 0.02, 0.06], [CCX, 0.12, CCZ]);

  kit.dynamic(labels);
  kit.own({ dispose: () => labels.geometry.dispose() });
  kit.optimize();

  const slot = (j: number, n: number) => {
    // Receiver 0 starts at the fill station under the nozzle (toward -Z from the tray centre).
    const a = (j / n) * Math.PI * 2;
    const radius = n === 1 ? 0 : 0.14;
    return { a, x: Math.sin(a) * radius, z: -Math.cos(a) * radius };
  };

  let layoutFor = -1;
  const layout = (n: number) => {
    if (n === layoutFor) return;
    layoutFor = n;
    tubes.count = n;
    fills.count = n;
    const planes: THREE.BufferGeometry[] = [];
    for (let j = 0; j < n; j++) {
      const { a, x, z } = slot(j, n);
      m4.makeTranslation(x, 0.075, z);
      tubes.setMatrixAt(j, m4);
      const p = atlas.plane(j + 1, 0.03);
      p.rotateX(-Math.PI / 2);
      p.rotateY(-a);
      p.translate(n === 1 ? 0.04 : x * 1.3, 0.02, n === 1 ? 0.04 : z * 1.3);
      planes.push(p);
    }
    tubes.instanceMatrix.needsUpdate = true;
    labels.geometry.dispose();
    labels.geometry = mergeGeometries(planes, false) ?? new THREE.BufferGeometry();
    for (const p of planes) p.dispose();
  };
  const scale = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();

  return {
    group: kit.group,
    parts: [
      { partId: 'reservoirs', object: reservoirs },
      { partId: 'gradient-valve', object: gradientValve },
      { partId: 'collector', object: collector },
      { partId: 'uvvis', object: uvvis },
      { partId: 'diverter', object: diverter },
      { partId: 'column', object: column },
    ],
    update(ctx) {
      const { snap } = ctx;
      const n = Math.max(1, Math.min(MAX_RECEIVERS, ctx.receivers));
      layout(n);
      const elute = snap && snap.stageId === 'elute' ? snap.elute : 0;
      const cutsDone = snap ? Math.min(n, snap.cutsDone) : 0;
      const afterElute = snap ? snap.stageIndex > 5 || snap.finished || (snap.pass === 2 && snap.stageId !== 'elute') : false;

      // Bands start stacked at the top and move down at different speeds, so
      // they separate; band j leaves the column at about cut j + 1.
      for (let j = 0; j < MAX_RECEIVERS; j++) {
        const travel = clamp01((elute * n) / (j + 1));
        const shown = j < n && elute > 0 && travel < 0.999;
        pos.set(0, COL_TOP - 0.05 - travel * (COL_TOP - COL_BOTTOM - 0.06), -0.05);
        m4.compose(pos, quat, scale.setScalar(shown ? 1 : 0));
        bands.setMatrixAt(j, m4);
      }
      bands.instanceMatrix.needsUpdate = true;

      // Valve lamps step through the three reagents with the gradient.
      for (let i = 0; i < 3; i++) {
        valveLamps.setColorAt(i, elute > 0 && Math.min(2, Math.floor(elute * 3)) === i ? lampOn : lampOff);
      }
      if (valveLamps.instanceColor) valveLamps.instanceColor.needsUpdate = true;
      uvMat.emissiveIntensity = elute > 0 ? 0.5 + 0.5 * (elute * n - Math.floor(elute * n)) : 0;

      // The tray turns one receiver per cut, bringing the next under the nozzle.
      tray.rotation.y = -(cutsDone / n) * Math.PI * 2;
      for (let j = 0; j < n; j++) {
        const f = afterElute ? 1 : clamp01(elute * n - j);
        const { x, z } = slot(j, n);
        pos.set(x, 0.02, z);
        m4.compose(pos, quat, scale.set(f > 0.001 ? 1 : 0, Math.max(0.001, f), f > 0.001 ? 1 : 0));
        fills.setMatrixAt(j, m4);
      }
      fills.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      kit.dispose();
    },
  };
};
