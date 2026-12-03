import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { ModuleSpec } from '../content/types';
import { INTERNALS } from './internals';
import type { InternalsBuild, InternalsContext } from './internals/types';
import { bayX, HOUSING, MODULE_BASE_Y, MODULE_Z } from './layout';
import type { Materials } from './materials';
import { MATERIAL_SPEC, SCENE_COLORS } from './materials';

/**
 * One physical module: the same object graph for all nine, which keeps the
 * code small and every animation uniform (spec section 4).
 *
 *   root      world placement; hover lift, exploded offset and swap slide add here
 *   └ inner   spun by the orbit ring in module focus
 *     ├ housing    rounded shell, clipped and faded in drill-down
 *     ├ trim       viewport frame, hinged access panel, lamp bezel (merged)
 *     ├ handle     the recessed access-panel handle
 *     ├ viewport   transmissive glass on the front face
 *     ├ idPlate    canvas-texture plate with the module ID (and cassette, on M04)
 *     ├ statusLamp filled circle / ring / triangle, one visible at a time
 *     └ internals  built on first drill-down, hidden otherwise
 *
 * The ports (quick-connects, collars, valves, jumpers) are instanced across
 * all modules in `ports.ts` and follow `root` each frame.
 */

export type LampState = 'running' | 'idle' | 'attention' | 'bypassed';

const H = HOUSING;
const FRONT = H.depth / 2;
const DIM_GREY = new THREE.Color('#8a8f94');
const BYPASS_GREY = new THREE.Color('#5d636a');

export interface Appearance {
  /** Housing opacity before the swap fade: 1 normal, 0.12 drilled into, 0.35 dimmed. */
  housingOpacity: number;
  /** Trim and plate opacity: stays solid when drilled into, dims with the module otherwise. */
  trimOpacity: number;
  /** 0..1 toward grey: desaturation when dimmed. */
  desaturate: number;
  /** Greyed out: bypassed by variant or cassette contract. */
  bypassed: boolean;
  /** 0.3..1 during the swap slide-out and slide-in. */
  swapOpacity: number;
}

export class ModuleShell {
  readonly spec: ModuleSpec;
  readonly index: number;
  readonly root = new THREE.Group();
  readonly inner = new THREE.Group();
  /** The rest position of `root`; offsets are applied on top of it each frame. */
  readonly home: THREE.Vector3;
  /** Local-clipping plane for the housing: keeps z <= constant (world). */
  readonly clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1000);
  readonly housingMat: THREE.MeshStandardMaterial;
  readonly trimMat: THREE.MeshStandardMaterial;
  readonly plateMat: THREE.MeshStandardMaterial;
  readonly lampMat: THREE.MeshBasicMaterial;
  internals: InternalsBuild | null = null;
  /** Internal part objects -> part id, for the focus raycast. */
  readonly partLookup = new Map<THREE.Object3D, string>();
  readonly partObjects: THREE.Object3D[] = [];

  private readonly lamps: Record<'filled' | 'ring' | 'triangle', THREE.Mesh>;
  private readonly plateCanvas: HTMLCanvasElement;
  private readonly plateTexture: THREE.CanvasTexture;
  private plateText = '';
  private readonly mats: Materials;
  private readonly housingBase: THREE.Color;
  private readonly trimBase: THREE.Color;
  private glass: THREE.Mesh;

  constructor(spec: ModuleSpec, index: number, mats: Materials) {
    this.spec = spec;
    this.index = index;
    this.mats = mats;
    this.home = new THREE.Vector3(bayX(index), MODULE_BASE_Y, MODULE_Z);
    this.root.position.copy(this.home);
    this.root.name = spec.id;
    this.root.add(this.inner);

    /* housing */
    this.housingMat = mats.stainless.clone();
    this.housingMat.transparent = true;
    this.housingMat.side = THREE.DoubleSide;
    this.housingMat.clippingPlanes = [this.clipPlane];
    this.housingBase = this.housingMat.color.clone();
    const housing = new THREE.Mesh(new RoundedBoxGeometry(H.width, H.height, H.depth, 2, 0.035), this.housingMat);
    housing.position.y = H.height / 2;
    housing.castShadow = true;
    housing.receiveShadow = true;
    housing.name = 'housing';
    this.inner.add(housing);

    /* trim: viewport frame, chamfer strip, hinged access panel with its hinge barrel, lamp bezel */
    this.trimMat = mats.stainless.clone();
    this.trimMat.transparent = true;
    this.trimBase = this.trimMat.color.clone();
    const vpW = 0.6;
    const vpH = 0.72;
    const vpY = 0.98;
    const f = 0.03;
    const z = FRONT + 0.008;
    const trimParts: THREE.BufferGeometry[] = [
      new THREE.BoxGeometry(vpW + 2 * f, f, 0.016).translate(0, vpY + vpH / 2 + f / 2, z),
      new THREE.BoxGeometry(vpW + 2 * f, f, 0.016).translate(0, vpY - vpH / 2 - f / 2, z),
      new THREE.BoxGeometry(f, vpH, 0.016).translate(-vpW / 2 - f / 2, vpY, z),
      new THREE.BoxGeometry(f, vpH, 0.016).translate(vpW / 2 + f / 2, vpY, z),
      // Chamfer strip along the top front edge.
      new THREE.BoxGeometry(H.width - 0.06, 0.035, 0.035)
        .rotateX(Math.PI / 4)
        .translate(0, H.height - 0.012, FRONT - 0.012),
      // Hinged access panel, with its hinge barrel on the lower edge.
      new THREE.BoxGeometry(0.7, 0.32, 0.012).translate(0, 0.33, FRONT + 0.006),
      new THREE.CylinderGeometry(0.012, 0.012, 0.66, 8).rotateZ(Math.PI / 2).translate(0, 0.165, FRONT + 0.014),
      // Lamp bezel.
      new THREE.CylinderGeometry(0.045, 0.045, 0.012, 16).rotateX(Math.PI / 2).translate(0.3, 1.49, FRONT + 0.006),
    ];
    const trimGeo = mergeGeometries(trimParts, false)!;
    for (const p of trimParts) p.dispose();
    const trim = new THREE.Mesh(trimGeo, this.trimMat);
    trim.castShadow = true;
    this.inner.add(trim);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.012), mats.gasket);
    handle.position.set(0, 0.44, FRONT + 0.009);
    this.inner.add(handle);

    /* viewport */
    this.glass = new THREE.Mesh(new THREE.PlaneGeometry(vpW, vpH), mats.glass);
    this.glass.position.set(0, vpY, FRONT + 0.004);
    this.glass.name = 'viewport';
    this.inner.add(this.glass);

    /* id plate */
    this.plateCanvas = document.createElement('canvas');
    this.plateCanvas.width = 256;
    this.plateCanvas.height = 96;
    this.plateTexture = new THREE.CanvasTexture(this.plateCanvas);
    this.plateTexture.colorSpace = THREE.SRGBColorSpace;
    this.plateTexture.anisotropy = 4;
    this.plateMat = new THREE.MeshStandardMaterial({
      map: this.plateTexture,
      metalness: 0.6,
      roughness: 0.45,
      transparent: true,
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1125), this.plateMat);
    plate.position.set(-0.2, 1.49, FRONT + 0.004);
    this.inner.add(plate);
    this.setPlate(spec.id);

    /* status lamp: one material, three shapes (status is never colour alone) */
    this.lampMat = new THREE.MeshBasicMaterial({ color: SCENE_COLORS.lampIdle, toneMapped: false, transparent: true });
    const lampZ = FRONT + 0.014;
    this.lamps = {
      filled: new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), this.lampMat),
      ring: new THREE.Mesh(new THREE.RingGeometry(0.02, 0.032, 24), this.lampMat),
      triangle: new THREE.Mesh(new THREE.CircleGeometry(0.038, 3).rotateZ(Math.PI / 2), this.lampMat),
    };
    for (const m of Object.values(this.lamps)) {
      m.position.set(0.3, 1.49, lampZ);
      m.visible = false;
      this.inner.add(m);
    }
    this.lamps.ring.visible = true;
  }

  /** Redraws the engraved plate when its text changes. */
  setPlate(line2: string) {
    const text = `${this.spec.id}|${line2 === this.spec.id ? '' : line2}`;
    if (text === this.plateText) return;
    this.plateText = text;
    const ctx = this.plateCanvas.getContext('2d');
    if (!ctx) return;
    const { width: w, height: h } = this.plateCanvas;
    ctx.fillStyle = MATERIAL_SPEC.gasket.color;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#6d747b';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#d6dbe0';
    ctx.textBaseline = 'middle';
    const second = line2 === this.spec.id ? '' : line2;
    ctx.font = `600 ${second ? 40 : 52}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(this.spec.id, 18, second ? 34 : h / 2);
    if (second) {
      ctx.font = '500 28px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#b9c0c7';
      ctx.fillText(second, 18, 72);
    }
    // Screw heads in the corners.
    ctx.fillStyle = '#8c939a';
    for (const [x, y] of [
      [14, 14],
      [w - 14, 14],
      [14, h - 14],
      [w - 14, h - 14],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    this.plateTexture.needsUpdate = true;
  }

  setLamp(state: LampState) {
    const shape = state === 'running' ? 'filled' : state === 'attention' ? 'triangle' : 'ring';
    this.lamps.filled.visible = shape === 'filled';
    this.lamps.ring.visible = shape === 'ring';
    this.lamps.triangle.visible = shape === 'triangle';
    const color =
      state === 'running'
        ? SCENE_COLORS.lampRunning
        : state === 'attention'
          ? SCENE_COLORS.lampAttention
          : SCENE_COLORS.lampIdle;
    this.lampMat.color.set(color);
  }

  /** Swaps the viewport glass material (the Reduced tier drops transmission). */
  setGlass(material: THREE.Material) {
    this.glass.material = material;
  }

  apply(a: Appearance) {
    const grey = a.bypassed ? BYPASS_GREY : DIM_GREY;
    const toGrey = a.bypassed ? Math.max(a.desaturate, 0.75) : a.desaturate;
    const housingOpacity = (a.bypassed ? Math.min(a.housingOpacity, 0.5) : a.housingOpacity) * a.swapOpacity;
    this.housingMat.color.copy(this.housingBase).lerp(grey, toGrey);
    this.housingMat.opacity = housingOpacity;
    this.housingMat.depthWrite = housingOpacity > 0.99;
    const trimOpacity = (a.bypassed ? Math.min(a.trimOpacity, 0.55) : a.trimOpacity) * a.swapOpacity;
    this.trimMat.color.copy(this.trimBase).lerp(grey, toGrey);
    this.trimMat.opacity = trimOpacity;
    this.trimMat.depthWrite = trimOpacity > 0.99;
    this.plateMat.opacity = trimOpacity;
    this.lampMat.opacity = Math.max(0.35, trimOpacity);
  }

  /** Builds the internals on first drill-down. */
  ensureInternals(): InternalsBuild | null {
    if (this.internals) return this.internals;
    const factory = INTERNALS[this.spec.id];
    if (!factory) return null;
    const build = factory(this.mats);
    build.group.visible = false;
    // Internals sit inside the housing: shadows from them would cost a second draw per part and show nothing.
    build.group.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = false;
    });
    this.inner.add(build.group);
    for (const { partId, object } of build.parts) {
      this.partObjects.push(object);
      object.traverse((o) => this.partLookup.set(o, partId));
    }
    this.internals = build;
    return build;
  }

  setInternalsVisible(visible: boolean) {
    if (this.internals) this.internals.group.visible = visible;
  }

  /** The glass clears out of the way in drill-down; the viewport frame stays solid. */
  setGlassVisible(visible: boolean) {
    this.glass.visible = visible;
  }

  updateInternals(ctx: InternalsContext) {
    if (this.internals && this.internals.group.visible) this.internals.update(ctx);
  }

  /** Walks up from a raycast hit to the part it belongs to. */
  partOf(object: THREE.Object3D): string | null {
    let o: THREE.Object3D | null = object;
    while (o) {
      const id = this.partLookup.get(o);
      if (id) return id;
      o = o.parent;
    }
    return null;
  }

  dispose() {
    this.internals?.dispose();
    this.plateTexture.dispose();
    this.root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    this.housingMat.dispose();
    this.trimMat.dispose();
    this.plateMat.dispose();
    this.lampMat.dispose();
  }
}
