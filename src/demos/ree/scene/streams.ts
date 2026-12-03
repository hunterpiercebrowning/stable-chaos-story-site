import * as THREE from 'three';
import type { LoopId } from '../content/types';
import { LOOP_PATHS, SPECIES_COLOR, type Flow, type Lane, type Species } from '../sim/flows';
import { hash01 } from '../sim/rng';
import {
  bayX,
  HOUSING,
  LOOP_Y,
  MANIFOLD,
  MODULE_BASE_Y,
  MODULE_Z,
  PORT_OFFSET_X,
  PORT_Z_LOCAL,
  RETURN_LINE,
} from './layout';
import { SCENE_COLORS } from './materials';

/**
 * Process streams (spec section 7). One pooled InstancedMesh of spheres,
 * capped at 1,200, advected along CatmullRom paths that follow the real
 * piping: down a module's outlet port, along the manifold (or the return line
 * behind the skid), and up into the next module's inlet. The three recycle
 * loops are real tubes arcing over the modules, dark until active.
 *
 * A particle's position is a pure function of (flow, slot, draw time): no
 * state carries between frames, so scrubbing the run clock backwards draws
 * exactly the frame the forward pass drew.
 */

export const MAX_PARTICLES = 1200;
/** Particle budget per flow at density 1. */
const PER_FLOW = 170;
/** Advection speed along a path, metres per second of run time. */
const SPEED = 0.55;
const LOOP_IDS: readonly LoopId[] = ['mid-fraction', 'reagent-recovery', 'second-pass'];

interface PathEntry {
  curve: THREE.CatmullRomCurve3;
  length: number;
  seed: number;
  /** Where rare earths park when they bind: the target bay's bed. */
  bay: number;
}

function stringSeed(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Points for a path between two bays in a lane. */
function lanePoints(from: number, to: number, lane: Lane): THREE.Vector3[] {
  const xa = bayX(from);
  const xb = bayX(to);
  const inside = MODULE_BASE_Y + 0.12;
  if (lane === 'loop') {
    const top = MODULE_BASE_Y + HOUSING.height;
    const mid = (xa + xb) / 2;
    const rise = LOOP_Y + Math.min(0.5, Math.abs(xb - xa) * 0.08);
    return [
      new THREE.Vector3(xa, top - 0.05, MODULE_Z),
      new THREE.Vector3(xa, top + 0.3, MODULE_Z),
      new THREE.Vector3(xa + (mid - xa) * 0.35, rise, MODULE_Z),
      new THREE.Vector3(mid, rise + 0.08, MODULE_Z),
      new THREE.Vector3(xb + (mid - xb) * 0.35, rise, MODULE_Z),
      new THREE.Vector3(xb, top + 0.3, MODULE_Z),
      new THREE.Vector3(xb, top - 0.05, MODULE_Z),
    ];
  }
  const dir = Math.sign(xb - xa) || 1;
  if (lane === 'return') {
    const zBack = MODULE_Z - HOUSING.depth / 2 + 0.1;
    return [
      new THREE.Vector3(xa, inside, zBack + 0.1),
      new THREE.Vector3(xa, MODULE_BASE_Y - 0.05, zBack - 0.05),
      new THREE.Vector3(xa + dir * 0.05, RETURN_LINE.y + 0.02, RETURN_LINE.z + 0.03),
      new THREE.Vector3((xa + xb) / 2, RETURN_LINE.y, RETURN_LINE.z),
      new THREE.Vector3(xb - dir * 0.05, RETURN_LINE.y + 0.02, RETURN_LINE.z + 0.03),
      new THREE.Vector3(xb, MODULE_BASE_Y - 0.05, zBack - 0.05),
      new THREE.Vector3(xb, inside, zBack + 0.1),
    ];
  }
  // Manifold: out of the upstream module's outlet port, along the manifold, into the inlet.
  const portZ = MODULE_Z + PORT_Z_LOCAL;
  const outX = xa + dir * PORT_OFFSET_X;
  const inX = xb - dir * PORT_OFFSET_X;
  return [
    new THREE.Vector3(xa, inside + 0.1, portZ - 0.2),
    new THREE.Vector3(outX, inside - 0.05, portZ),
    new THREE.Vector3(outX, MODULE_BASE_Y - 0.1, portZ + 0.1),
    new THREE.Vector3(outX + dir * 0.08, MANIFOLD.y + 0.02, MANIFOLD.z),
    new THREE.Vector3((outX + inX) / 2, MANIFOLD.y, MANIFOLD.z),
    new THREE.Vector3(inX - dir * 0.08, MANIFOLD.y + 0.02, MANIFOLD.z),
    new THREE.Vector3(inX, MODULE_BASE_Y - 0.1, portZ + 0.1),
    new THREE.Vector3(inX, inside - 0.05, portZ),
    new THREE.Vector3(xb, inside + 0.1, portZ - 0.2),
  ];
}

export class Streams {
  readonly group = new THREE.Group();
  private readonly mesh: THREE.InstancedMesh;
  private readonly paths = new Map<string, PathEntry>();
  private readonly loopMeshes = new Map<LoopId, THREE.Mesh>();
  private readonly loopMats = new Map<LoopId, THREE.MeshStandardMaterial>();
  private readonly colors: Record<Species, THREE.Color>;

  private readonly v = new THREE.Vector3();
  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly s = new THREE.Vector3(1, 1, 1);

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 6), mat, MAX_PARTICLES);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    // Allocates the instanceColor buffer once, at full capacity.
    this.mesh.setColorAt(0, new THREE.Color(SPECIES_COLOR['rare-earth']));
    this.group.add(this.mesh);

    this.colors = {
      'rare-earth': new THREE.Color(SPECIES_COLOR['rare-earth']),
      impurity: new THREE.Color(SPECIES_COLOR.impurity),
      reagent: new THREE.Color(SPECIES_COLOR.reagent),
      product: new THREE.Color(SPECIES_COLOR.product),
      water: new THREE.Color(SPECIES_COLOR.water),
    };

    // The three loops are geometry from the start: dark until active.
    for (const loop of LOOP_IDS) {
      const { from, to } = LOOP_PATHS[loop];
      const entry = this.path(`loop:${loop}`, from, to, 'loop');
      const loopMat = new THREE.MeshStandardMaterial({
        color: '#2a333c',
        metalness: 0.6,
        roughness: 0.4,
        emissive: SCENE_COLORS.water,
        emissiveIntensity: 0,
      });
      const tube = new THREE.Mesh(new THREE.TubeGeometry(entry.curve, 64, 0.03, 10, false), loopMat);
      tube.castShadow = true;
      tube.name = `loop:${loop}`;
      this.loopMeshes.set(loop, tube);
      this.loopMats.set(loop, loopMat);
      this.group.add(tube);
    }
  }

  private path(key: string, from: number, to: number, lane: Lane): PathEntry {
    let entry = this.paths.get(key);
    if (!entry) {
      const curve = new THREE.CatmullRomCurve3(lanePoints(from, to, lane), false, 'centripetal');
      entry = { curve, length: curve.getLength(), seed: stringSeed(key), bay: to };
      this.paths.set(key, entry);
    }
    return entry;
  }

  /**
   * Draws the flows at run time `t`. `frozen` (reduced motion) holds every
   * particle at its phase; `flows` empty (no run) draws nothing.
   */
  update(flows: readonly Flow[], t: number, frozen: boolean, activeLoops: readonly LoopId[]) {
    const { v, m, q, s } = this;
    let n = 0;
    const time = frozen ? 0 : t;
    for (const flow of flows) {
      const entry = this.path(flow.key, flow.from, flow.to, flow.lane);
      const count = Math.min(Math.round(flow.density * PER_FLOW), MAX_PARTICLES - n);
      const travel = (time * SPEED) / entry.length;
      const color = this.colors[flow.species];
      for (let j = 0; j < count; j++) {
        const phase = hash01(entry.seed + j * 7919);
        // Binding streams run a longer cycle so a steady share of them is parked in the bed.
        const span = flow.stopAt === null ? 1 : 1.6;
        const u = (((phase + travel) % 1) + 1) % 1 * span;
        if (flow.stopAt !== null && u >= flow.stopAt) {
          // Bound: parked inside the target module's bed, jittered by slot.
          const bx = bayX(entry.bay);
          v.set(
            bx + (hash01(entry.seed + j * 31) - 0.5) * 0.32,
            MODULE_BASE_Y + 0.35 + hash01(entry.seed + j * 57) * 0.9,
            MODULE_Z + (hash01(entry.seed + j * 83) - 0.5) * 0.5,
          );
        } else {
          entry.curve.getPointAt(Math.min(u, 1), v);
          // A little spread across the pipe bore so streams read as volume, not a bead chain.
          v.x += (hash01(entry.seed + j * 13) - 0.5) * 0.03;
          v.y += (hash01(entry.seed + j * 17) - 0.5) * 0.03;
          v.z += (hash01(entry.seed + j * 19) - 0.5) * 0.03;
        }
        m.compose(v, q, s);
        this.mesh.setMatrixAt(n, m);
        this.mesh.setColorAt(n, color);
        n++;
      }
      if (n >= MAX_PARTICLES) break;
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    for (const loop of LOOP_IDS) {
      const mat = this.loopMats.get(loop)!;
      const on = activeLoops.includes(loop);
      mat.emissiveIntensity = on ? 1.1 : 0;
      mat.color.set(on ? SCENE_COLORS.water : '#2a333c');
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
    for (const mesh of this.loopMeshes.values()) mesh.geometry.dispose();
    for (const mat of this.loopMats.values()) mat.dispose();
  }
}
