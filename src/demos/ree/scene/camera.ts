import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ViewState } from '../state/machine';
import { cubicInOut } from './anim';
import { bayX, CABINET, HOUSING, MODULE_BASE_Y, MODULE_Z } from './layout';

/**
 * The camera rig (spec section 5). The rig only ever moves in response to a
 * view state: `goTo(view)` computes the pose and tweens position and target
 * together on the shared cubic curve. Nothing else in the codebase moves the
 * camera. During a tween the controls are off and the canvas ignores input;
 * in Cinematic the rig orbits on its own and consumes no input either.
 */

export interface Pose {
  target: THREE.Vector3;
  position: THREE.Vector3;
}

const OVERVIEW: Pose = { target: new THREE.Vector3(0, 1.0, 0), position: new THREE.Vector3(9.5, 6.5, 11) };
const EXPLODED: Pose = { target: new THREE.Vector3(0, 1.4, 0), position: new THREE.Vector3(7.0, 7.5, 13) };
const CINEMATIC_CENTRE = new THREE.Vector3(0, 1.2, 0);
const CINEMATIC_RADIUS = 13;
const CINEMATIC_HEIGHT = 5.2;
const CINEMATIC_RATE = 0.04;
/** Half the skid length plus a margin: what must fit across a portrait viewport. */
const PORTRAIT_HALF_WIDTH = 6.6;

/** Centre of a module's bay, or of the control cabinet for M10. */
export function moduleCentre(moduleId: string, index: number | null): THREE.Vector3 {
  if (moduleId === 'M10' || index === null) return new THREE.Vector3(CABINET.x, CABINET.height / 2, CABINET.z);
  return new THREE.Vector3(bayX(index), MODULE_BASE_Y + HOUSING.height / 2, MODULE_Z);
}

export class CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly controls: OrbitControls;
  private from: Pose | null = null;
  private to: Pose | null = null;
  private elapsed = 0;
  private duration = 0.9;
  private cinematic = false;
  private cinematicAngle = 0;
  private portrait = false;
  private onDone: (() => void) | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    this.camera.position.copy(OVERVIEW.position);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 4;
    this.controls.maxDistance = 26;
    this.controls.target.copy(OVERVIEW.target);
    this.controls.update();
  }

  get tweening() {
    return this.to !== null;
  }

  get inCinematic() {
    return this.cinematic;
  }

  setAspect(aspect: number, portrait: boolean) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.portrait = portrait;
    this.controls.maxDistance = Math.max(26, this.fitDistance(OVERVIEW) + 2);
  }

  /** Distance along a pose's direction at which the full skid fits the viewport width. */
  private fitDistance(pose: Pose): number {
    const halfV = THREE.MathUtils.degToRad(this.camera.fov / 2);
    const halfH = Math.atan(Math.tan(halfV) * this.camera.aspect);
    const needed = PORTRAIT_HALF_WIDTH / Math.tan(halfH);
    return Math.max(pose.position.distanceTo(pose.target), needed);
  }

  /** On a narrow viewport the overview and exploded poses pull back to frame the whole skid. */
  private fitted(pose: Pose): Pose {
    if (!this.portrait) return pose;
    const dir = new THREE.Vector3().subVectors(pose.position, pose.target).normalize();
    return { target: pose.target.clone(), position: pose.target.clone().addScaledVector(dir, this.fitDistance(pose)) };
  }

  poseFor(view: ViewState, moduleIndex: (id: string) => number | null): Pose {
    switch (view.kind) {
      case 'loading':
      case 'overview':
        return this.fitted(OVERVIEW);
      case 'exploded':
        return this.fitted(EXPLODED);
      case 'module-focus': {
        const c = moduleCentre(view.moduleId, moduleIndex(view.moduleId));
        return { target: c, position: c.clone().add(new THREE.Vector3(0, 1.4, 2.6)) };
      }
      case 'swap': {
        const c = moduleCentre(view.moduleId, moduleIndex(view.moduleId)).add(new THREE.Vector3(0, 0, 0.8));
        return { target: c, position: c.clone().add(new THREE.Vector3(0, 1.4, 3.4)) };
      }
      case 'cinematic':
        return {
          target: CINEMATIC_CENTRE.clone(),
          position: this.orbitPoint(Math.atan2(this.camera.position.x, this.camera.position.z)),
        };
    }
  }

  private orbitPoint(angle: number): THREE.Vector3 {
    return new THREE.Vector3(
      Math.sin(angle) * CINEMATIC_RADIUS,
      CINEMATIC_HEIGHT,
      Math.cos(angle) * CINEMATIC_RADIUS,
    );
  }

  /** Tweens to the view's pose. `seconds` is 0.9, or 0.2 under reduced motion. */
  goTo(view: ViewState, moduleIndex: (id: string) => number | null, seconds: number, onDone: () => void) {
    const to = this.poseFor(view, moduleIndex);
    this.from = { target: this.controls.target.clone(), position: this.camera.position.clone() };
    this.to = to;
    this.elapsed = 0;
    this.duration = seconds;
    this.cinematic = view.kind === 'cinematic';
    this.cinematicAngle = Math.atan2(to.position.x, to.position.z);
    this.controls.enabled = false;
    this.onDone = onDone;
  }

  update(dt: number) {
    if (this.to && this.from) {
      this.elapsed += dt;
      const k = cubicInOut(this.elapsed / this.duration);
      this.camera.position.lerpVectors(this.from.position, this.to.position, k);
      this.controls.target.lerpVectors(this.from.target, this.to.target, k);
      this.camera.lookAt(this.controls.target);
      if (this.elapsed >= this.duration) {
        this.to = null;
        this.from = null;
        this.controls.enabled = !this.cinematic;
        this.controls.update();
        const done = this.onDone;
        this.onDone = null;
        done?.();
      }
      return;
    }
    if (this.cinematic) {
      this.cinematicAngle += CINEMATIC_RATE * dt;
      this.camera.position.copy(this.orbitPoint(this.cinematicAngle));
      this.controls.target.copy(CINEMATIC_CENTRE);
      this.camera.lookAt(CINEMATIC_CENTRE);
      return;
    }
    this.controls.update();
  }

  dispose() {
    this.controls.dispose();
  }
}
