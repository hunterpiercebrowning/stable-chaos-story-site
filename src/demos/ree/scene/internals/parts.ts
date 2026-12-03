import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Materials } from '../materials';

/**
 * Primitive builders shared by the module internals. Every geometry, material
 * and texture made here is registered with a `Kit`, so a module's `dispose()`
 * frees exactly what it created and never the shared materials.
 */

/** Pipe and elbow radial segments (spec section 4 detail budget). */
export const PIPE_SEGMENTS = 12;
/** Bolts are 8-sided cylinders, not 32. */
export const BOLT_SEGMENTS = 8;

export class Kit {
  readonly group = new THREE.Group();
  readonly materials: Materials;
  private readonly owned: { dispose(): void }[] = [];

  /** Part groups, so merged meshes stay under the part they came from. */
  private readonly parts = new Set<THREE.Object3D>();
  /** Containers that move as a whole: merged inside, never into their parent. */
  private readonly rigids = new Set<THREE.Object3D>();
  /** Objects `update()` changes individually: left exactly as built. */
  private readonly dynamics = new Set<THREE.Object3D>();

  constructor(materials: Materials) {
    this.materials = materials;
  }

  /** Marks a container that `update()` moves or hides as a whole. Returns it. */
  rigid<T extends THREE.Object3D>(obj: T): T {
    this.rigids.add(obj);
    return obj;
  }

  /** Marks objects whose transform, visibility or geometry `update()` changes. */
  dynamic(...objs: THREE.Object3D[]): void {
    for (const o of objs) this.dynamics.add(o);
  }

  /**
   * The draw-call pass, run once at the end of a build. Within each rigid
   * container (the module group and every `rigid()`), static meshes that
   * share a material and a part are merged into one mesh under that part.
   * Dynamic objects and instanced meshes are left alone, so `update()` still
   * finds everything it drives, and each part object still owns its meshes.
   */
  optimize(): void {
    this.group.updateMatrixWorld(true);
    const roots = [this.group, ...this.rigids];
    const inverse = new THREE.Matrix4();
    const rel = new THREE.Matrix4();

    for (const root of roots) {
      let startPart: THREE.Object3D = root;
      for (let a: THREE.Object3D | null = root; a && a !== this.group.parent; a = a.parent) {
        if (this.parts.has(a)) {
          startPart = a;
          break;
        }
      }
      const buckets = new Map<string, { dest: THREE.Object3D; material: THREE.Material; meshes: THREE.Mesh[] }>();
      const walk = (obj: THREE.Object3D, part: THREE.Object3D) => {
        for (const c of obj.children) {
          if (this.rigids.has(c) || this.dynamics.has(c)) continue;
          const nextPart = this.parts.has(c) ? c : part;
          const mesh = c as THREE.Mesh;
          if (mesh.isMesh && !(c as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(mesh.material)) {
            const material = mesh.material as THREE.Material;
            const key = `${nextPart.uuid}:${material.uuid}`;
            let b = buckets.get(key);
            if (!b) buckets.set(key, (b = { dest: nextPart, material, meshes: [] }));
            b.meshes.push(mesh);
          }
          walk(c, nextPart);
        }
      };
      walk(root, startPart);

      for (const { dest, material, meshes } of buckets.values()) {
        if (meshes.length < 2) continue;
        inverse.copy(dest.matrixWorld).invert();
        const geos = meshes.map((m) => {
          const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          for (const name of Object.keys(g.attributes)) {
            if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
          }
          if (!g.attributes.uv) {
            g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
          }
          if (!g.attributes.normal) g.computeVertexNormals();
          g.clearGroups();
          g.applyMatrix4(rel.multiplyMatrices(inverse, m.matrixWorld));
          return g;
        });
        const merged = mergeGeometries(geos, false);
        for (const g of geos) g.dispose();
        if (!merged) continue;
        for (const m of meshes) {
          // Children of a merged mesh (rare) move up to keep their world pose.
          for (const child of [...m.children]) dest.attach(child);
          m.removeFromParent();
        }
        this.mesh(merged, material, dest);
      }
    }
  }

  /** Registers a disposable (geometry, material, texture) and returns it. */
  own<T extends { dispose(): void }>(x: T): T {
    this.owned.push(x);
    return x;
  }

  /** A clone of a shared material that this module may animate. */
  clone<T extends THREE.Material>(m: T): T {
    return this.own(m.clone() as T);
  }

  standard(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    return this.own(new THREE.MeshStandardMaterial(params));
  }

  mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = this.group): THREE.Mesh {
    this.own(geometry);
    const m = new THREE.Mesh(geometry, material);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /** A named part group, parented to the kit (or `parent`), for the hover callout. */
  part(name: string, parent: THREE.Object3D = this.group): THREE.Group {
    const g = new THREE.Group();
    g.name = name;
    this.parts.add(g);
    parent.add(g);
    return g;
  }

  dispose(): void {
    for (const x of this.owned) x.dispose();
    this.owned.length = 0;
  }
}

/* ── solids ───────────────────────────────────────────── */

export function cylinder(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  radius: number,
  height: number,
  pos: [number, number, number],
  segments = 20,
): THREE.Mesh {
  const m = kit.mesh(new THREE.CylinderGeometry(radius, radius, height, segments), material, parent);
  m.position.set(...pos);
  return m;
}

export function box(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  size: [number, number, number],
  pos: [number, number, number],
): THREE.Mesh {
  const m = kit.mesh(new THREE.BoxGeometry(...size), material, parent);
  m.position.set(...pos);
  return m;
}

/**
 * A vertical tank with dished ends, as a lathe profile. `pos` is the centre of
 * the tank's base; the tank rises `height` from there.
 */
export function tank(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  radius: number,
  height: number,
  pos: [number, number, number],
  segments = 24,
): THREE.Mesh {
  const dish = Math.min(radius * 0.35, height * 0.2);
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, 0));
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.sin(a) * radius, dish - Math.cos(a) * dish));
  }
  for (let i = 0; i <= 4; i++) {
    const a = (i / 4) * (Math.PI / 2);
    pts.push(new THREE.Vector2(Math.cos(a) * radius, height - dish + Math.sin(a) * dish));
  }
  pts.push(new THREE.Vector2(0, height));
  const m = kit.mesh(new THREE.LatheGeometry(pts, segments), material, parent);
  m.position.set(...pos);
  return m;
}

/** A pipe run through `points` with rounded joints (12 radial segments). */
export function pipe(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  points: [number, number, number][],
  radius = 0.012,
): THREE.Mesh {
  const path = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'catmullrom',
    0.05,
  );
  return kit.mesh(new THREE.TubeGeometry(path, Math.max(8, points.length * 8), radius, PIPE_SEGMENTS, false), material, parent);
}

/** A pitched-blade impeller on a shaft; spin the returned group about Y. */
export function impeller(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  radius: number,
  shaft: number,
  pos: [number, number, number],
  blades = 4,
): THREE.Group {
  const g = kit.rigid(new THREE.Group());
  g.position.set(...pos);
  parent.add(g);
  cylinder(kit, g, material, 0.008, shaft, [0, shaft / 2, 0], 8);
  cylinder(kit, g, material, 0.018, 0.03, [0, 0, 0], 12);
  const bladeGeo = kit.own(new THREE.BoxGeometry(radius, 0.006, radius * 0.35));
  for (let i = 0; i < blades; i++) {
    const b = new THREE.Mesh(bladeGeo, material);
    const a = (i / blades) * Math.PI * 2;
    b.position.set(Math.cos(a) * radius * 0.5, 0, -Math.sin(a) * radius * 0.5);
    b.rotation.y = a;
    b.rotation.x = Math.PI / 4;
    b.castShadow = true;
    g.add(b);
  }
  return g;
}

/** Ring of instanced 8-sided bolts around Y at `pos`. */
export function boltRing(
  kit: Kit,
  parent: THREE.Object3D,
  material: THREE.Material,
  ringRadius: number,
  count: number,
  pos: [number, number, number],
): THREE.InstancedMesh {
  const geo = kit.own(new THREE.CylinderGeometry(0.006, 0.006, 0.01, BOLT_SEGMENTS));
  const inst = new THREE.InstancedMesh(geo, material, count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    m.makeTranslation(pos[0] + Math.cos(a) * ringRadius, pos[1], pos[2] + Math.sin(a) * ringRadius);
    inst.setMatrixAt(i, m);
  }
  parent.add(inst);
  return inst;
}

/* ── canvas textures ─────────────────────────────────── */

export function canvasTexture(kit: Kit, w: number, h: number): { tex: THREE.CanvasTexture; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = kit.own(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return { tex, ctx };
}

/** A round gauge dial face with tick marks and no numbers; the needle is a separate mesh. */
export function gauge(kit: Kit, parent: THREE.Object3D, radius: number, pos: [number, number, number]): THREE.Object3D {
  const { tex, ctx } = canvasTexture(kit, 128, 128);
  ctx.fillStyle = '#f2f2ee';
  ctx.beginPath();
  ctx.arc(64, 64, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#26292c';
  ctx.lineWidth = 3;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    ctx.lineTo(64 + Math.cos(a) * (i % 5 === 0 ? 38 : 44), 64 + Math.sin(a) * (i % 5 === 0 ? 38 : 44));
    ctx.stroke();
  }
  ctx.strokeStyle = '#d85a30';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 64, 50, Math.PI * 1.95, Math.PI * 2.25);
  ctx.stroke();
  tex.needsUpdate = true;
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  const bezel = kit.mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 1.12, 0.012, 20), kit.materials.stainless, g);
  bezel.rotation.x = Math.PI / 2;
  const face = kit.mesh(new THREE.CircleGeometry(radius, 24), kit.standard({ map: tex, roughness: 0.4 }), g);
  face.position.z = 0.0065;
  const needle = kit.mesh(new THREE.BoxGeometry(radius * 0.08, radius * 0.85, 0.003), kit.standard({ color: '#1a1a1a' }), g);
  needle.geometry.translate(0, radius * 0.4, 0);
  needle.position.z = 0.009;
  needle.name = 'needle';
  kit.dynamic(needle);
  return g;
}

/** Sets a gauge needle (from `gauge`) to 0..1 of its sweep. */
export function setGauge(g: THREE.Object3D, value: number): void {
  const needle = g.getObjectByName('needle');
  if (needle) needle.rotation.z = Math.PI * 0.75 - Math.max(0, Math.min(1, value)) * Math.PI * 1.5;
}

/** A small numbered label plate texture ("1", "2" …) for vials and receivers. */
export function numberTexture(kit: Kit, n: number): THREE.CanvasTexture {
  const { tex, ctx } = canvasTexture(kit, 64, 64);
  ctx.fillStyle = '#e8e4d9';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#26292c';
  ctx.font = 'bold 40px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), 32, 34);
  tex.needsUpdate = true;
  return tex;
}

/**
 * One texture holding the numbers 1 to `count`, and a plane builder whose UVs
 * pick one cell, so a ring of numbered labels merges into a single draw.
 */
export function numberAtlas(kit: Kit, count: number): { material: THREE.MeshStandardMaterial; plane: (n: number, size: number) => THREE.PlaneGeometry } {
  const cell = 64;
  const { tex, ctx } = canvasTexture(kit, cell * count, cell);
  ctx.fillStyle = '#e8e4d9';
  ctx.fillRect(0, 0, cell * count, cell);
  ctx.fillStyle = '#26292c';
  ctx.font = 'bold 40px ui-monospace, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < count; i++) {
    ctx.strokeStyle = '#96a1ac';
    ctx.strokeRect(i * cell + 1, 1, cell - 2, cell - 2);
    ctx.fillText(String(i + 1), i * cell + cell / 2, cell / 2 + 2);
  }
  tex.needsUpdate = true;
  const material = kit.standard({ map: tex, roughness: 0.6 });
  const plane = (n: number, size: number) => {
    const g = new THREE.PlaneGeometry(size, size);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (n - 1 + uv.getX(i)) / count);
    return g;
  };
  return { material, plane };
}

/** A transparent liquid-coloured material for fills and hazes. */
export function liquid(kit: Kit, color: THREE.ColorRepresentation, opacity = 0.6): THREE.MeshStandardMaterial {
  return kit.standard({ color, roughness: 0.2, metalness: 0, transparent: true, opacity, depthWrite: false });
}

/** A glowing indicator material; drive `emissiveIntensity` from the snapshot. */
export function lamp(kit: Kit, color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  return kit.standard({ color, emissive: color, emissiveIntensity: 0, roughness: 0.4 });
}

export const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
/** Rotation angle for idle motion: still under reduced motion. */
export const spin = (time: number, rate: number, reduced: boolean) => (reduced ? 0 : time * rate);
/** Scales a fill mesh (unit height, base at y=0) to `f` of full height; hides it when empty. */
export function setFill(m: THREE.Object3D, f: number): void {
  const v = clamp01(f);
  m.visible = v > 0.001;
  m.scale.y = Math.max(0.001, v);
}
