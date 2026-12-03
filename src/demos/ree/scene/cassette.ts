import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { CassetteManifest } from '../content/types';
import { box, cylinder, Kit } from './internals/parts';
import { MATERIAL_SPEC, type Materials } from './materials';

/**
 * A hot-swap cassette: a cassette-body shell (deliberately unlike the
 * stainless housings), a window onto the resin bed, quick-connect nubs top and
 * bottom, an RFID tag and an engraved ID plate. A roadmap cassette (no binder
 * identified) is a ghosted wireframe instead: dashed outlines at 40% opacity,
 * desaturated, with an empty bed.
 *
 * About 0.25 × 0.45 × 0.18 m, origin at the centre of the body. Free what it
 * made with `disposeCassetteMesh`; the shared materials are left alone.
 */

const W = 0.25;
const H = 0.45;
const D = 0.18;

/** Whole-cell cassettes carry a paler, granular bed. */
const BED_COLOR: Record<CassetteManifest['format'], string> = {
  bead: MATERIAL_SPEC.resin.color,
  'whole-cell': '#e3dcc4',
  membrane: '#d8cfb8',
  monolith: '#b99d66',
};

function idPlate(kit: Kit, id: string, ghost: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const g = canvas.getContext('2d')!;
  g.fillStyle = ghost ? '#9aa0a6' : '#c9ced3';
  g.fillRect(0, 0, 256, 64);
  g.font = 'bold 34px ui-monospace, Menlo, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  // Engraved look: a light offset under the dark cut.
  g.fillStyle = 'rgba(255,255,255,0.6)';
  g.fillText(id, 129, 35);
  g.fillStyle = '#26292c';
  g.fillText(id, 128, 33);
  const tex = kit.own(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function buildCassetteMesh(
  materials: Materials,
  manifest: CassetteManifest,
  opts: { ghost?: boolean } = {},
): THREE.Group {
  const kit = new Kit(materials);
  const ghost = opts.ghost === true || manifest.status === 'no-binder-identified';
  const root = kit.group;
  root.name = manifest.id;
  const bodyGeo = kit.own(new RoundedBoxGeometry(W, H, D, 3, 0.018));

  if (ghost) {
    const fill = kit.standard({ color: '#9aa0a6', transparent: true, opacity: 0.08, depthWrite: false, roughness: 0.8 });
    root.add(new THREE.Mesh(bodyGeo, fill));
    const dashed = kit.own(
      new THREE.LineDashedMaterial({ color: '#b4b9be', dashSize: 0.018, gapSize: 0.012, transparent: true, opacity: 0.4 }),
    );
    const outline = (geo: THREE.BufferGeometry, pos: [number, number, number] = [0, 0, 0]) => {
      const lines = new THREE.LineSegments(kit.own(new THREE.EdgesGeometry(geo, 20)), dashed);
      lines.computeLineDistances();
      lines.position.set(...pos);
      root.add(lines);
      return lines;
    };
    outline(kit.own(new THREE.BoxGeometry(W, H, D)));
    // Window frame and nub outlines, so the ghost reads as the same object with an empty bed.
    outline(kit.own(new THREE.BoxGeometry(W * 0.62, H * 0.62, 0.01)), [0, -0.02, D / 2 + 0.002]);
    for (const y of [H / 2 + 0.02, -H / 2 - 0.02]) {
      outline(kit.own(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8)), [-0.06, y, 0]);
      outline(kit.own(new THREE.CylinderGeometry(0.018, 0.018, 0.04, 8)), [0.06, y, 0]);
    }
    const plate = new THREE.Mesh(
      kit.own(new THREE.PlaneGeometry(0.16, 0.04)),
      kit.standard({ map: idPlate(kit, manifest.id, true), transparent: true, opacity: 0.4 }),
    );
    plate.position.set(0, H / 2 - 0.045, D / 2 + 0.002);
    root.add(plate);
  } else {
    const body = new THREE.Mesh(bodyGeo, materials.cassetteBody);
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Window onto the resin bed.
    const bedMat = kit.standard({
      color: BED_COLOR[manifest.format],
      roughness: manifest.format === 'whole-cell' ? 1 : MATERIAL_SPEC.resin.roughness,
      flatShading: manifest.format === 'whole-cell',
    });
    const bed = box(kit, root, bedMat, [W * 0.56, H * 0.56, 0.02], [0, -0.02, D / 2 - 0.012]);
    bed.castShadow = false;
    const win = box(kit, root, materials.glass, [W * 0.62, H * 0.62, 0.006], [0, -0.02, D / 2 + 0.001]);
    win.castShadow = false;
    // Window bezel.
    for (const [sx, sy, px, py] of [
      [W * 0.66, 0.012, 0, -0.02 + H * 0.31],
      [W * 0.66, 0.012, 0, -0.02 - H * 0.31],
      [0.012, H * 0.62, W * 0.325, -0.02],
      [0.012, H * 0.62, -W * 0.325, -0.02],
    ] as const) {
      box(kit, root, materials.gasket, [sx, sy, 0.01], [px, py, D / 2 + 0.002]);
    }

    // Quick-connect nubs, top and bottom.
    for (const y of [H / 2 + 0.02, -H / 2 - 0.02]) {
      for (const x of [-0.06, 0.06]) {
        cylinder(kit, root, materials.piping, 0.016, 0.04, [x, y, 0], 12);
        cylinder(kit, root, materials.gasket, 0.02, 0.01, [x, y + (y > 0 ? -0.014 : 0.014), 0], 12);
      }
    }

    // RFID tag on the side.
    box(kit, root, materials.accent, [0.004, 0.06, 0.05], [W / 2 + 0.002, H / 2 - 0.08, 0]);

    // Engraved ID plate.
    const plate = new THREE.Mesh(
      kit.own(new THREE.PlaneGeometry(0.16, 0.04)),
      kit.standard({ map: idPlate(kit, manifest.id, false), metalness: 0.6, roughness: 0.35 }),
    );
    plate.position.set(0, H / 2 - 0.045, D / 2 + 0.002);
    root.add(plate);
  }

  kit.optimize();
  root.userData.disposeCassette = () => kit.dispose();
  return root;
}

/** Frees the geometries, textures and materials `buildCassetteMesh` created. */
export function disposeCassetteMesh(group: THREE.Object3D): void {
  const fn = group.userData.disposeCassette as (() => void) | undefined;
  fn?.();
  group.removeFromParent();
}
