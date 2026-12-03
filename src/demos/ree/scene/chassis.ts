import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createDeckMaterial } from './deckMaterial';
import {
  BAY_COUNT,
  bayX,
  CABINET,
  CABLE_TRAY,
  FOOT_BOTTOM_Y,
  HOUSING,
  MANIFOLD,
  MEMBER,
  MODULE_BASE_Y,
  MODULE_Z,
  PORT_OFFSET_X,
  RETURN_LINE,
  SKID,
} from './layout';
import type { Materials } from './materials';

/**
 * The chassis, built once: welded box-section frame with cross-braces at the
 * bay boundaries, tread-plate deck, levelling feet, the process manifold and
 * return line, cable tray, back guard rail and the control cabinet.
 *
 * Draw calls are the budget that matters here, so static members are merged
 * into one geometry per material and every repeated part (feet, bolts, tees,
 * couplings, brackets, rail segments, instrument drops) is an InstancedMesh.
 */

const HALF_L = SKID.length / 2;
const HALF_D = SKID.depth / 2;

/** A box of size (w, h, d) centred at (x, y, z). */
function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(w, h, d).translate(x, y, z);
}

/** A box stretched between two points, `t` thick: braces and diagonals. */
function strut(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.BufferGeometry {
  const dir = new THREE.Vector3().subVectors(b, a);
  const geo = new THREE.BoxGeometry(t, dir.length(), t);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
  return geo.applyMatrix4(m);
}

function merged(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  // mergeGeometries needs a consistent attribute set; every primitive here is indexed with position/normal/uv.
  const geo = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!geo) throw new Error('[ree-demo] chassis merge failed');
  return geo;
}

function instanced(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  matrices: THREE.Matrix4[],
  shadows = true,
): THREE.InstancedMesh {
  const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  return mesh;
}

const at = (x: number, y: number, z: number, rotY = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY),
    new THREE.Vector3(1, 1, 1),
  );

export interface Chassis {
  group: THREE.Group;
  deckMaterial: THREE.MeshStandardMaterial;
}

export function buildChassis(mats: Materials): Chassis {
  const group = new THREE.Group();
  group.name = 'chassis';

  /* ── frame (brushed steel, one merged mesh) ─────────────── */
  const frameParts: THREE.BufferGeometry[] = [];
  const my = -MEMBER / 2;
  // Perimeter and centre longitudinals.
  for (const z of [-HALF_D + MEMBER / 2, 0, HALF_D - MEMBER / 2]) frameParts.push(box(SKID.length, MEMBER, MEMBER, 0, my, z));
  // Transverse members at both ends and at every bay boundary.
  const boundaries = [-HALF_L + MEMBER / 2, HALF_L - MEMBER / 2];
  for (let k = 0; k <= BAY_COUNT; k++) boundaries.push(bayX(0) - 0.6 + k * 1.2);
  for (const x of boundaries) frameParts.push(box(MEMBER, MEMBER, SKID.depth - 2 * MEMBER, x, my, 0));

  // Bay rails the modules ride on, with posts and cross-braces at the bay boundaries.
  const railTop = MODULE_BASE_Y;
  const railZ = [MODULE_Z - HOUSING.depth / 2 + 0.12, MODULE_Z + HOUSING.depth / 2 - 0.12];
  const railStart = bayX(0) - 0.6;
  const railEnd = bayX(BAY_COUNT - 1) + 0.6;
  for (const z of railZ) frameParts.push(box(railEnd - railStart, 0.08, 0.08, (railStart + railEnd) / 2, railTop - 0.04, z));
  for (let k = 0; k <= BAY_COUNT; k++) {
    const x = railStart + k * 1.2;
    for (const z of railZ) frameParts.push(box(0.08, railTop - 0.08, 0.08, x, (railTop - 0.08) / 2, z));
    // One diagonal brace per boundary, across the bay depth.
    frameParts.push(strut(new THREE.Vector3(x, 0.04, railZ[0]), new THREE.Vector3(x, railTop - 0.1, railZ[1]), 0.05));
  }
  // Pipe stands under the manifold and the return line.
  for (let i = 0; i < BAY_COUNT; i++) {
    frameParts.push(box(0.04, MANIFOLD.y - MANIFOLD.radius, 0.04, bayX(i) + 0.45, (MANIFOLD.y - MANIFOLD.radius) / 2, MANIFOLD.z));
    frameParts.push(
      box(0.04, RETURN_LINE.y - RETURN_LINE.radius, 0.04, bayX(i) + 0.45, (RETURN_LINE.y - RETURN_LINE.radius) / 2, RETURN_LINE.z),
    );
  }
  // Cable tray: a U channel running to the control cabinet.
  const trayStart = -HALF_L + 0.3;
  const trayEnd = CABINET.x - CABINET.width / 2;
  const trayLen = trayEnd - trayStart;
  const trayX = (trayStart + trayEnd) / 2;
  frameParts.push(box(trayLen, 0.01, 0.2, trayX, CABLE_TRAY.y, CABLE_TRAY.z));
  frameParts.push(box(trayLen, 0.06, 0.01, trayX, CABLE_TRAY.y + 0.03, CABLE_TRAY.z - 0.1));
  frameParts.push(box(trayLen, 0.06, 0.01, trayX, CABLE_TRAY.y + 0.03, CABLE_TRAY.z + 0.1));

  const frame = new THREE.Mesh(merged(frameParts), mats.frame);
  frame.castShadow = true;
  frame.receiveShadow = true;
  group.add(frame);

  /* ── deck ───────────────────────────────────────────────── */
  const deckMaterial = createDeckMaterial();
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(SKID.length, SKID.depth), deckMaterial);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = 0.002;
  deck.receiveShadow = true;
  group.add(deck);

  /* ── levelling feet, with adjuster threads ──────────────── */
  const footTop = -MEMBER;
  const footH = footTop - FOOT_BOTTOM_Y;
  const footParts: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.075, 0.08, 0.03, 16).translate(0, FOOT_BOTTOM_Y + 0.015, 0),
    new THREE.CylinderGeometry(0.018, 0.018, footH, 8).translate(0, FOOT_BOTTOM_Y + footH / 2, 0),
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 6).translate(0, FOOT_BOTTOM_Y + footH * 0.62, 0),
  ];
  for (let k = 0; k < 8; k++) {
    footParts.push(
      new THREE.TorusGeometry(0.019, 0.004, 4, 8).rotateX(Math.PI / 2).translate(0, FOOT_BOTTOM_Y + 0.07 + k * 0.022, 0),
    );
  }
  const footXs = [-HALF_L + 0.2, -1.95, 1.95, HALF_L - 0.2];
  const footMatrices = footXs.flatMap((x) => [at(x, 0, -HALF_D + 0.1), at(x, 0, HALF_D - 0.1)]);
  group.add(instanced(merged(footParts), mats.piping, footMatrices));

  /* ── bolts: 8-sided heads at every rail post ────────────── */
  const boltMatrices: THREE.Matrix4[] = [];
  for (let k = 0; k <= BAY_COUNT; k++) {
    const x = railStart + k * 1.2;
    for (const z of railZ) {
      boltMatrices.push(at(x - 0.025, railTop + 0.006, z), at(x + 0.025, railTop + 0.006, z));
    }
  }
  group.add(instanced(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), mats.frame, boltMatrices, false));

  /* ── process manifold and return line (piping) ──────────── */
  const pipeParts: THREE.BufferGeometry[] = [];
  const pipeLen = SKID.length - 0.7;
  const elbowR = 0.14;
  const addLine = (y: number, z: number, r: number) => {
    pipeParts.push(new THREE.CylinderGeometry(r, r, pipeLen, 16).rotateZ(Math.PI / 2).translate(0, y, z));
    // Elbows at both ends turning down to the deck: 12 radial segments per the detail budget.
    for (const side of [-1, 1]) {
      const elbow = new THREE.TorusGeometry(elbowR, r, 12, 12, Math.PI / 2);
      // The arc runs from +X to +Y about its centre: as-is it turns the right-hand end down;
      // rotated a quarter turn it mirrors onto the left-hand end.
      if (side === -1) elbow.rotateZ(Math.PI / 2);
      elbow.translate(side * (pipeLen / 2), y - elbowR, z);
      pipeParts.push(elbow);
      const drop = y - elbowR;
      pipeParts.push(
        new THREE.CylinderGeometry(r, r, drop, 16).translate(side * (pipeLen / 2 + elbowR), drop / 2, z),
      );
    }
  };
  addLine(MANIFOLD.y, MANIFOLD.z, MANIFOLD.radius);
  addLine(RETURN_LINE.y, RETURN_LINE.z, RETURN_LINE.radius);
  const pipes = new THREE.Mesh(merged(pipeParts), mats.piping);
  pipes.castShadow = true;
  group.add(pipes);

  // A tee at each bay on the manifold: a sleeve and a short branch up.
  const teeGeo = merged([
    new THREE.CylinderGeometry(MANIFOLD.radius + 0.01, MANIFOLD.radius + 0.01, 0.16, 16).rotateZ(Math.PI / 2),
    new THREE.CylinderGeometry(0.034, 0.034, 0.1, 12).translate(0, 0.06, 0),
  ]);
  group.add(
    instanced(
      teeGeo,
      mats.piping,
      Array.from({ length: BAY_COUNT }, (_, i) => at(bayX(i), MANIFOLD.y, MANIFOLD.z)),
    ),
  );

  // A pair of quick-connect couplings per bay, where the module jumpers land.
  const couplingMatrices: THREE.Matrix4[] = [];
  for (let i = 0; i < BAY_COUNT; i++) {
    for (const s of [-1, 1]) couplingMatrices.push(at(bayX(i) + s * PORT_OFFSET_X, MANIFOLD.y + 0.075, MANIFOLD.z));
  }
  group.add(instanced(new THREE.CylinderGeometry(0.042, 0.042, 0.07, 12), mats.piping, couplingMatrices));
  group.add(
    instanced(
      new THREE.CylinderGeometry(0.046, 0.046, 0.012, 12).translate(0, 0.04, 0),
      mats.gasket,
      couplingMatrices,
      false,
    ),
  );

  /* ── cable tray brackets and instrument drops ───────────── */
  const bracketGeo = merged([
    new THREE.BoxGeometry(0.05, CABLE_TRAY.y, 0.05).translate(0, CABLE_TRAY.y / 2, -0.12),
    new THREE.BoxGeometry(0.05, 0.03, 0.26).translate(0, CABLE_TRAY.y - 0.02, 0),
  ]);
  const bracketXs: number[] = [];
  for (let x = trayStart + 0.1; x < trayEnd; x += 1.2) bracketXs.push(x);
  group.add(instanced(bracketGeo, mats.frame, bracketXs.map((x) => at(x, 0, CABLE_TRAY.z))));

  const backZ = MODULE_Z - HOUSING.depth / 2;
  const dropLen = CABLE_TRAY.z + 0.1 - backZ;
  const dropGeo = new THREE.CylinderGeometry(0.012, 0.012, Math.abs(dropLen), 6).rotateX(Math.PI / 2);
  group.add(
    instanced(
      dropGeo,
      mats.gasket,
      Array.from({ length: BAY_COUNT }, (_, i) => at(bayX(i) + 0.3, CABLE_TRAY.y - 0.05, (CABLE_TRAY.z + backZ) / 2)),
      false,
    ),
  );

  /* ── guard rail along the back edge ─────────────────────── */
  const railBackZ = -HALF_D + 0.03;
  const postXs: number[] = [];
  for (let k = 0; k <= 10; k++) postXs.push(-HALF_L + 0.03 + (k * (SKID.length - 0.06)) / 10);
  group.add(
    instanced(
      new THREE.BoxGeometry(0.05, 1.1, 0.05).translate(0, 0.55, 0),
      mats.frame,
      postXs.map((x) => at(x, 0, railBackZ)),
    ),
  );
  const segLen = (SKID.length - 0.06) / 10;
  const segMatrices: THREE.Matrix4[] = [];
  for (let k = 0; k < 10; k++) {
    const x = postXs[k] + segLen / 2;
    segMatrices.push(at(x, 1.08, railBackZ), at(x, 0.56, railBackZ));
  }
  group.add(instanced(new THREE.BoxGeometry(segLen, 0.04, 0.04), mats.frame, segMatrices));

  /* ── control cabinet (anchors the M10 overlay) ──────────── */
  const cabinetBody = new THREE.Mesh(
    new RoundedBoxGeometry(CABINET.width, CABINET.height, CABINET.depth, 2, 0.02).translate(
      CABINET.x,
      CABINET.height / 2,
      CABINET.z,
    ),
    mats.accent,
  );
  cabinetBody.castShadow = true;
  cabinetBody.receiveShadow = true;
  group.add(cabinetBody);
  const cabinetTrim = new THREE.Mesh(
    merged([
      // Door seam, handle and a cable gland on the roof where the tray terminates.
      box(0.006, CABINET.height - 0.2, 0.01, CABINET.x + CABINET.width / 2 + 0.003, CABINET.height / 2, CABINET.z),
      box(0.02, 0.18, 0.03, CABINET.x + CABINET.width / 2 + 0.012, CABINET.height * 0.55, CABINET.z + CABINET.depth * 0.3),
      new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12).translate(CABINET.x, CABINET.height + 0.03, CABINET.z - 0.3),
    ]),
    mats.stainless,
  );
  group.add(cabinetTrim);
  // Screen on the cabinet's front face.
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.2, 0.14),
    new THREE.MeshStandardMaterial({ color: '#0b1a22', emissive: '#1d9e75', emissiveIntensity: 0.25, roughness: 0.3 }),
  );
  screen.position.set(CABINET.x, CABINET.height * 0.78, CABINET.z + CABINET.depth / 2 + 0.002);
  group.add(screen);

  return { group, deckMaterial };
}
