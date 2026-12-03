import * as THREE from 'three';
import { SCENE_COLORS } from '../materials';
import type { InternalsFactory } from './types';
import { box, canvasTexture, clamp01, cylinder, Kit, lamp, liquid, pipe, spin, tank } from './parts';

/**
 * M08 Regeneration and CIP. Chevrons run backwards round the recirculation
 * loop during Regenerate (`snap.regen`), the CIP spray head fires, the
 * cycle-count display ticks when the counter increments
 * (`snap.counterIncremented`), and one new point lands on the capacity-fade
 * plate. The plate is qualitative: no axis numbers, no absolute counts.
 */

const CHEVRONS = 14;

export const buildM08: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const scl = new THREE.Vector3();

  // Regeneration reagent tanks.
  const tanks = kit.part('tanks');
  const tints = ['#d9b27a', '#9fc6de'];
  for (let i = 0; i < 2; i++) {
    const x = -0.26 + i * 0.17;
    tank(kit, tanks, glass, 0.075, 0.6, [x, 0.8, -0.38]);
    const fill = new THREE.Mesh(kit.own(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 18)), liquid(kit, tints[i], 0.55));
    fill.position.set(x, 1.04, -0.38);
    tanks.add(fill);
    cylinder(kit, tanks, stainless, 0.078, 0.02, [x, 1.41, -0.38], 18);
  }
  box(kit, tanks, frame, [0.36, 0.02, 0.18], [-0.175, 0.79, -0.38]);
  for (const x of [-0.33, -0.02]) box(kit, tanks, frame, [0.02, 0.7, 0.02], [x, 0.44, -0.3]);

  // Recirculation pump loop, with chevrons that run in reverse during Regenerate.
  const pump = kit.part('pump');
  box(kit, pump, accent, [0.14, 0.1, 0.12], [0.2, 0.18, -0.2]);
  const pumpHead = cylinder(kit, pump, gasket, 0.045, 0.025, [0.2, 0.18, -0.13], 16);
  pumpHead.rotation.x = Math.PI / 2;
  const loopPts: [number, number, number][] = [
    [0.2, 0.18, -0.12],
    [0.2, 0.18, 0.3],
    [0.2, 1.1, 0.3],
    [0.2, 1.1, -0.2],
    [0.2, 0.3, -0.2],
  ];
  pipe(kit, pump, piping, loopPts, 0.014);
  const loopCurve = new THREE.CatmullRomCurve3(loopPts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.05);
  const chevGeo = kit.own(new THREE.ConeGeometry(0.018, 0.04, 8));
  const chevMat = lamp(kit, SCENE_COLORS.reagent);
  const chevrons = new THREE.InstancedMesh(chevGeo, chevMat, CHEVRONS);
  pump.add(chevrons);
  pipe(kit, pump, piping, [
    [-0.26, 0.8, -0.38],
    [-0.26, 0.4, -0.25],
    [0.13, 0.2, -0.2],
  ], 0.008);

  // CIP spray head with a spray cone.
  const spray = kit.part('spray');
  cylinder(kit, spray, piping, 0.01, 0.2, [-0.1, 1.42, 0.12], 10);
  const head = kit.mesh(new THREE.SphereGeometry(0.035, 14, 10), stainless, spray);
  head.position.set(-0.1, 1.3, 0.12);
  const sprayMat = kit.standard({ color: '#cfe8f5', transparent: true, opacity: 0, depthWrite: false, roughness: 0.2 });
  const cone = kit.mesh(new THREE.ConeGeometry(0.2, 0.4, 20, 1, true), sprayMat, spray);
  cone.position.set(-0.1, 1.08, 0.12);

  // Capacity-test flow cell.
  const capacity = kit.part('capacity');
  const cellLamp = lamp(kit, SCENE_COLORS.water);
  box(kit, capacity, stainless, [0.08, 0.06, 0.06], [0.2, 0.7, 0.3]);
  box(kit, capacity, cellLamp, [0.025, 0.025, 0.062], [0.2, 0.7, 0.3]);
  // The capacity-fade plate: a falling curve of past points, one new point per regeneration.
  const plot = canvasTexture(kit, 192, 128);
  const plate = kit.mesh(new THREE.PlaneGeometry(0.2, 0.133), kit.standard({ map: plot.tex, emissive: '#ffffff', emissiveMap: plot.tex, emissiveIntensity: 0.55 }), capacity);
  plate.position.set(-0.05, 0.7, 0.5);
  box(kit, capacity, accent, [0.22, 0.15, 0.015], [-0.05, 0.7, 0.49]);
  const drawPlot = (newPoint: number) => {
    const g = plot.ctx;
    g.fillStyle = '#0e1216';
    g.fillRect(0, 0, 192, 128);
    g.strokeStyle = '#96a1ac';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(16, 10);
    g.lineTo(16, 114);
    g.lineTo(182, 114);
    g.stroke();
    const y = (u: number) => 20 + u * u * 60;
    g.fillStyle = '#96a1ac';
    for (let i = 0; i < 7; i++) {
      const u = i / 8;
      g.beginPath();
      g.arc(24 + u * 150, y(u), 4, 0, Math.PI * 2);
      g.fill();
    }
    if (newPoint > 0) {
      g.globalAlpha = newPoint;
      g.fillStyle = SCENE_COLORS.rareEarth;
      g.beginPath();
      g.arc(24 + (7 / 8) * 150, y(7 / 8), 6, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
    plot.tex.needsUpdate = true;
  };

  // Cycle-count display: a tick lamp and a "+1" flag, never an absolute count.
  const counter = kit.part('counter');
  box(kit, counter, accent, [0.16, 0.08, 0.02], [0.2, 1.3, 0.35]);
  const disp = canvasTexture(kit, 128, 64);
  const dispMesh = kit.mesh(new THREE.PlaneGeometry(0.14, 0.07), kit.standard({ map: disp.tex, emissive: '#ffffff', emissiveMap: disp.tex, emissiveIntensity: 0.7 }), counter);
  dispMesh.position.set(0.2, 1.3, 0.361);
  const drawCounter = (ticked: boolean) => {
    const g = disp.ctx;
    g.fillStyle = '#0e1216';
    g.fillRect(0, 0, 128, 64);
    g.strokeStyle = '#2c353f';
    g.lineWidth = 2;
    g.strokeRect(4, 4, 120, 56);
    g.fillStyle = ticked ? SCENE_COLORS.rareEarth : '#2c353f';
    g.font = 'bold 34px ui-monospace, Menlo, monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('+1', 64, 34);
    disp.tex.needsUpdate = true;
  };

  kit.dynamic(pumpHead);
  kit.optimize();

  let plotKey = -1;
  let counterKey = -1;

  return {
    group: kit.group,
    parts: [
      { partId: 'tanks', object: tanks },
      { partId: 'pump', object: pump },
      { partId: 'spray', object: spray },
      { partId: 'capacity', object: capacity },
      { partId: 'counter', object: counter },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const regenerating = snap?.stageId === 'regenerate';
      const r = snap ? snap.regen : 0;
      pumpHead.rotation.z = -spin(time, regenerating ? 6 : 0.3, reducedMotion);

      // Chevrons point and travel against the loading direction.
      const n = regenerating ? CHEVRONS : 0;
      for (let i = 0; i < CHEVRONS; i++) {
        const u = 1 - (((reducedMotion ? 0 : time * 0.35) + i / CHEVRONS) % 1);
        const p = loopCurve.getPointAt(u);
        const tangent = loopCurve.getTangentAt(u).negate();
        q.setFromUnitVectors(up, tangent);
        const s = i < n ? 1 : 0;
        m4.compose(p, q, scl.setScalar(s));
        chevrons.setMatrixAt(i, m4);
      }
      chevrons.instanceMatrix.needsUpdate = true;
      chevMat.emissiveIntensity = regenerating ? 0.9 : 0;

      sprayMat.opacity = regenerating ? 0.25 * Math.sin(Math.PI * clamp01(r * 1.2)) : 0;
      cellLamp.emissiveIntensity = regenerating && r > 0.6 ? 1 : 0;

      const newPoint = snap ? clamp01((r - 0.6) / 0.3) : 0;
      const pk = Math.round(newPoint * 20);
      if (pk !== plotKey) {
        plotKey = pk;
        drawPlot(newPoint);
      }
      const ticked = snap ? snap.counterIncremented === 1 : false;
      const ck = ticked ? 1 : 0;
      if (ck !== counterKey) {
        counterKey = ck;
        drawCounter(ticked);
      }
    },
    dispose() {
      kit.dispose();
    },
  };
};
