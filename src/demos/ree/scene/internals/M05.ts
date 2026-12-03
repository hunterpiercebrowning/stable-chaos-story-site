import * as THREE from 'three';
import { SCENE_COLORS } from '../materials';
import type { InternalsFactory } from './types';
import { box, canvasTexture, cylinder, Kit, liquid, pipe, setFill, spin, tank } from './parts';

/**
 * M05 Wash. The conductivity trace falls and plateaus across the stage
 * (`snap.wash`), and the three-way diverter swings once the plateau is
 * reached. The trace has no axis numbers: it shows the shape, not a value.
 */

/** Fraction of the wash stage at which the trace is treated as plateaued. */
const PLATEAU_AT = 0.72;

const trace = (u: number) => 0.18 + 0.72 * Math.exp(-5.5 * u);

export const buildM05: InternalsFactory = (materials) => {
  const kit = new Kit(materials);
  const { stainless, glass, piping, accent, frame, gasket } = materials;

  // Wash reservoir.
  const reservoir = kit.part('reservoir');
  tank(kit, reservoir, glass, 0.13, 0.8, [-0.24, 0.1, -0.2]);
  const washGeo = kit.own(new THREE.CylinderGeometry(0.122, 0.122, 1, 24));
  washGeo.translate(0, 0.5, 0);
  const wash = new THREE.Mesh(washGeo, liquid(kit, '#9fc6de', 0.4));
  wash.position.set(-0.24, 0.13, -0.2);
  reservoir.add(wash);
  cylinder(kit, reservoir, stainless, 0.135, 0.025, [-0.24, 0.91, -0.2], 24);

  // Proportioning pump.
  const pump = kit.part('pump');
  box(kit, pump, accent, [0.16, 0.1, 0.12], [-0.08, 0.2, 0.2]);
  cylinder(kit, pump, frame, 0.04, 0.1, [0.04, 0.2, 0.2], 14).rotation.z = Math.PI / 2;
  const pumpHead = cylinder(kit, pump, gasket, 0.045, 0.025, [-0.08, 0.2, 0.275], 16);
  pumpHead.rotation.x = Math.PI / 2;
  pipe(kit, pump, piping, [
    [-0.24, 0.12, -0.07],
    [-0.24, 0.12, 0.2],
    [-0.16, 0.2, 0.2],
  ], 0.01);

  // Static mixer.
  const mixer = kit.part('mixer');
  cylinder(kit, mixer, glass, 0.028, 0.36, [0.05, 0.62, 0.2], 14).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) {
    const el = box(kit, mixer, stainless, [0.045, 0.045, 0.003], [0.05, 0.62, 0.075 + i * 0.05]);
    el.rotation.z = (i % 2 ? 1 : -1) * Math.PI / 4;
  }
  pipe(kit, mixer, piping, [
    [0.0, 0.2, 0.2],
    [0.05, 0.3, 0.2],
    [0.05, 0.44, 0.38],
    [0.05, 0.62, 0.38],
  ], 0.01);

  // Conductivity cell with a trace display.
  const conductivity = kit.part('conductivity');
  box(kit, conductivity, stainless, [0.08, 0.06, 0.06], [0.05, 0.9, 0.2]);
  box(kit, conductivity, accent, [0.2, 0.13, 0.02], [0.05, 1.08, 0.3]);
  const { tex, ctx: g } = canvasTexture(kit, 192, 112);
  const screen = kit.mesh(new THREE.PlaneGeometry(0.18, 0.105), kit.standard({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.6 }), conductivity);
  screen.position.set(0.05, 1.08, 0.311);
  pipe(kit, conductivity, piping, [
    [0.05, 0.62, 0.02],
    [0.05, 0.9, 0.02],
    [0.05, 0.9, 0.17],
  ], 0.01);
  let drawn = -1;
  const drawTrace = (u: number) => {
    const key = Math.round(u * 120);
    if (key === drawn) return;
    drawn = key;
    g.fillStyle = '#0e1216';
    g.fillRect(0, 0, 192, 112);
    g.strokeStyle = '#2c353f';
    g.lineWidth = 1;
    for (let y = 16; y < 112; y += 24) {
      g.beginPath();
      g.moveTo(8, y);
      g.lineTo(184, y);
      g.stroke();
    }
    if (key > 0) {
      g.strokeStyle = SCENE_COLORS.water;
      g.lineWidth = 3;
      g.beginPath();
      const n = key;
      for (let i = 0; i <= n; i++) {
        const v = i / 120;
        const x = 8 + v * 176;
        const y = 104 - trace(v) * 92;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    tex.needsUpdate = true;
  };
  drawTrace(0);

  // Three-way diverter to raffinate.
  const diverter = kit.part('diverter');
  const DX = 0.28;
  cylinder(kit, diverter, stainless, 0.045, 0.1, [DX, 0.9, 0.05], 16);
  cylinder(kit, diverter, piping, 0.018, 0.26, [DX, 0.9, 0.05], 12).rotation.z = Math.PI / 2;
  cylinder(kit, diverter, piping, 0.018, 0.4, [DX, 0.66, 0.05], 12);
  const handle = new THREE.Group();
  handle.position.set(DX, 0.97, 0.05);
  diverter.add(handle);
  box(kit, handle, materials.gasket, [0.012, 0.03, 0.012], [0, 0.015, 0]);
  const lever = box(kit, handle, materials.accent, [0.14, 0.012, 0.02], [0.05, 0.03, 0]);
  lever.castShadow = true;
  pipe(kit, diverter, piping, [
    [0.05, 0.9, 0.17],
    [0.05, 0.9, 0.05],
    [DX - 0.12, 0.9, 0.05],
  ], 0.01);

  kit.rigid(handle);
  kit.dynamic(pumpHead, wash);
  kit.optimize();

  return {
    group: kit.group,
    parts: [
      { partId: 'reservoir', object: reservoir },
      { partId: 'pump', object: pump },
      { partId: 'mixer', object: mixer },
      { partId: 'conductivity', object: conductivity },
      { partId: 'diverter', object: diverter },
    ],
    update(ctx) {
      const { snap, time, reducedMotion } = ctx;
      const u = snap ? snap.wash : 0;
      const washing = snap?.stageId === 'wash';
      pumpHead.rotation.z = spin(time, washing ? 6 : 0.4, reducedMotion);
      setFill(wash, 0.85 - 0.45 * u);
      drawTrace(u);
      // The diverter swings to raffinate while washing, back once the trace plateaus.
      const switched = u >= PLATEAU_AT;
      handle.rotation.y = washing && !switched ? Math.PI / 2 : 0;
    },
    dispose() {
      kit.dispose();
    },
  };
};
