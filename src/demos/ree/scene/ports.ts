import * as THREE from 'three';
import { BAY_COUNT, bayX, MANIFOLD, PORT_OFFSET_X, PORT_Z_LOCAL } from './layout';
import type { Materials } from './materials';

/**
 * Module ports, instanced across all nine bays: an inlet and an outlet
 * quick-connect plus a drain under each module, a retracting collar and a
 * quarter-turn valve lever on each quick-connect, and the flexible jumper
 * from each quick-connect down to its coupling on the manifold.
 *
 * These are the parts that animate during a swap, and the jumpers are what
 * stretches in the exploded view, so the whole set is rewritten every frame
 * from each module's root position: 9 x 7 matrices, no allocation.
 */

export interface PortPose {
  /** World position of the module root (housing bottom-centre). */
  root: THREE.Vector3;
  /** 0 open .. 1 closed (lever turns a quarter). */
  valve: number;
  /** 0 engaged .. 1 retracted (collar slides up off the coupling). */
  collar: number;
}

const SIDES = [-1, 1] as const;
const UP = new THREE.Vector3(0, 1, 0);

export class Ports {
  readonly group = new THREE.Group();
  private readonly bodies: THREE.InstancedMesh;
  private readonly collars: THREE.InstancedMesh;
  private readonly valves: THREE.InstancedMesh;
  private readonly jumpers: THREE.InstancedMesh;

  private readonly m = new THREE.Matrix4();
  private readonly q = new THREE.Quaternion();
  private readonly p = new THREE.Vector3();
  private readonly s = new THREE.Vector3(1, 1, 1);
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();

  constructor(mats: Materials) {
    // Body: the male half hanging under the module.
    this.bodies = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.09, 12).translate(0, -0.045, 0),
      mats.piping,
      BAY_COUNT * 3,
    );
    this.collars = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.043, 0.043, 0.035, 12), mats.gasket, BAY_COUNT * 2);
    this.valves = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, 0.014, 0.022).translate(0.055, 0, 0),
      mats.accent,
      BAY_COUNT * 2,
    );
    // Unit-length hose along +Y, stretched between its two ends each frame.
    this.jumpers = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 10, 1, true), mats.gasket, BAY_COUNT * 2);
    for (const mesh of [this.bodies, this.collars, this.valves, this.jumpers]) {
      mesh.castShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  update(poses: readonly PortPose[]) {
    const { m, q, p, s, a, b, dir } = this;
    poses.forEach((pose, i) => {
      const r = pose.root;
      SIDES.forEach((side, k) => {
        const slot = i * 2 + k;
        const x = r.x + side * PORT_OFFSET_X;
        const z = r.z + PORT_Z_LOCAL;
        // Body.
        p.set(x, r.y, z);
        m.compose(p, q.identity(), s.set(1, 1, 1));
        this.bodies.setMatrixAt(i * 3 + k, m);
        // Collar: sits at the port tip, slides up 40 mm when retracted.
        p.set(x, r.y - 0.075 + pose.collar * 0.04, z);
        m.compose(p, q.identity(), s);
        this.collars.setMatrixAt(slot, m);
        // Valve lever: along the pipe when open, across it when closed.
        p.set(x + side * 0.035, r.y - 0.03, z);
        q.setFromAxisAngle(UP, (side === 1 ? 0 : Math.PI) + (pose.valve * Math.PI) / 2);
        m.compose(p, q, s);
        this.valves.setMatrixAt(slot, m);
        // Jumper: from the port tip down to its coupling on the manifold.
        a.set(x, r.y - 0.09 + pose.collar * 0.04, z);
        b.set(bayX(i) + side * PORT_OFFSET_X, MANIFOLD.y + 0.11, MANIFOLD.z);
        dir.subVectors(b, a);
        const len = dir.length();
        q.setFromUnitVectors(UP, dir.divideScalar(len || 1));
        p.addVectors(a, b).multiplyScalar(0.5);
        m.compose(p, q, s.set(1, len, 1));
        this.jumpers.setMatrixAt(slot, m);
        s.set(1, 1, 1);
      });
      // Drain, toward the back.
      p.set(r.x, r.y, r.z - 0.3);
      m.compose(p, q.identity(), s.set(0.8, 0.7, 0.8));
      this.bodies.setMatrixAt(i * 3 + 2, m);
      s.set(1, 1, 1);
    });
    this.bodies.instanceMatrix.needsUpdate = true;
    this.collars.instanceMatrix.needsUpdate = true;
    this.valves.instanceMatrix.needsUpdate = true;
    this.jumpers.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    for (const mesh of [this.bodies, this.collars, this.valves, this.jumpers]) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}
