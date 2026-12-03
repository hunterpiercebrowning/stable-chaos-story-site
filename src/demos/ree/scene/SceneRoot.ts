import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { AVAILABLE_CASSETTES, getCassette } from '../content/cassettes';
import { BAY_MODULES, getModule } from '../content/modules';
import { UI } from '../content/ui';
import { flowsAt } from '../sim/flows';
import { focusedModuleId, type ViewState } from '../state/machine';
import { drawTime, getAdvisory, getSnapshot, useDemo, type DemoState } from '../state/store';
import { approach, cubicInOut, lerp, overshoot, windowed } from './anim';
import { CameraRig } from './camera';
import { buildChassis } from './chassis';
import type { InternalsContext } from './internals/types';
import { bayX, CABINET, FOOT_BOTTOM_Y, HOUSING, MODULE_BASE_Y, MODULE_Z } from './layout';
import { createMaterials, MATERIAL_SPEC, SCENE_COLORS, type Materials } from './materials';
import { ModuleShell, type LampState } from './module';
import { Overlay, type ScreenPoint } from './overlay';
import { Ports, type PortPose } from './ports';
import { Streams } from './streams';

/**
 * The 3D scene: one renderer, one camera rig, the chassis, nine module shells,
 * the instanced ports and the particle streams, plus the DOM overlay.
 *
 * It reads the store every frame and reacts to view changes; it writes back
 * only through store actions (FOCUS / OVERVIEW / SWAP_END, hover, the
 * transition flag, the tier). The camera moves only in response to a view
 * change, via the rig.
 */

export interface SceneHandle {
  dispose(): void;
  /** Module id under a client-space point (bay bounding boxes only), for drag-and-drop of cassettes. */
  pickModule(clientX: number, clientY: number): string | null;
}

const SWAP_SECONDS = 2.4;
const EXPLODE_SECONDS = 0.7;
const HOVER_SECONDS = 0.12;
const LONG_PRESS_MS = 500;
const CLICK_SLOP_PX = 6;
const TIER_WINDOW_S = 3;
const TIER_MIN_FPS = 45;
const HOVER_LIFT = 0.04;
/** Bay bounding box, local to the module root: the full 1.0 x 1.8 x 1.4 envelope. */
const BAY_MIN = new THREE.Vector3(-0.5, 0, -0.7);
const BAY_MAX = new THREE.Vector3(0.5, 1.8, 0.7);

interface ModuleAnim {
  hover: number;
  focus: number;
  dim: number;
  spin: number;
}

/** Throws if a WebGL context cannot be created (caller falls back to the SVG schematic). */
export function createScene(
  canvas: HTMLCanvasElement,
  overlayHost: HTMLDivElement,
  opts: { tier: 'full' | 'reduced' },
): SceneHandle {
  let tier = opts.tier;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: tier === 'full', powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('[ree-demo] no WebGL context');
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = tier === 'full';
  // PCFSoftShadowMap is deprecated in three r183 and aliased to PCFShadowMap, which is soft-filtered.
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.localClippingEnabled = true;

  const scene = new THREE.Scene();
  const initial = useDemo.getState();
  scene.background = new THREE.Color(initial.theme === 'light' ? SCENE_COLORS.backdropLight : SCENE_COLORS.backdropDark);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.85;

  /* ── lights ─────────────────────────────────────────── */
  const sun = new THREE.DirectionalLight('#ffffff', 1.6);
  sun.position.set(6, 9, 5);
  sun.castShadow = tier === 'full';
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight('#dfe8f0', '#3a3f45', 0.35));

  // Two small panels over the cassette bay, so M04 reads as the focal object.
  const focalLights: THREE.Light[] = [];
  const focalSpots = [-0.28, 0.28].map((dx) => new THREE.Vector3(bayX(3) + dx, 2.7, MODULE_Z + 0.45));
  const addFocalLights = (kind: 'full' | 'reduced') => {
    for (const l of focalLights) scene.remove(l);
    focalLights.length = 0;
    for (const at of focalSpots) {
      if (kind === 'full') {
        const rect = new THREE.RectAreaLight('#ffffff', 5, 0.8, 0.3);
        rect.position.copy(at);
        rect.lookAt(at.x, MODULE_BASE_Y + 1.0, MODULE_Z + 0.7);
        focalLights.push(rect);
      } else {
        const point = new THREE.PointLight('#ffffff', 2.2, 4, 2);
        point.position.copy(at);
        focalLights.push(point);
      }
    }
    for (const l of focalLights) scene.add(l);
  };
  if (tier === 'full') RectAreaLightUniformsLib.init();
  addFocalLights(tier);

  /* ── ground ─────────────────────────────────────────── */
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.22 }));
  catcher.rotation.x = -Math.PI / 2;
  catcher.position.y = FOOT_BOTTOM_Y;
  catcher.receiveShadow = true;
  scene.add(catcher);

  /* ── skid ───────────────────────────────────────────── */
  let mats: Materials = createMaterials(tier === 'full');
  const chassis = buildChassis(mats);
  scene.add(chassis.group);

  const modules = BAY_MODULES.map((spec) => new ModuleShell(spec, spec.bayIndex!, mats));
  for (const m of modules) scene.add(m.root);
  const anims: ModuleAnim[] = modules.map(() => ({ hover: 0, focus: 0, dim: 0, spin: 0 }));
  const indexOf = (id: string): number | null => {
    const i = modules.findIndex((m) => m.spec.id === id);
    return i === -1 ? null : i;
  };

  const ports = new Ports(mats);
  scene.add(ports.group);
  const portPoses: PortPose[] = modules.map((m) => ({ root: m.root.position, valve: 0, collar: 0 }));

  const streams = new Streams();
  scene.add(streams.group);

  // The orbit ring: drag it to spin the focused module alone.
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.86, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: SCENE_COLORS.rareEarth, transparent: true, opacity: 0.55, toneMapped: false }),
  );
  ring.visible = false;
  ring.position.y = 0.012;
  scene.add(ring);

  const overlay = new Overlay(overlayHost, modules.length);
  const m10 = getModule('M10');
  overlay.anchor.addEventListener('click', () => useDemo.getState().dispatch({ type: 'FOCUS', moduleId: 'M10' }));

  /* ── camera ─────────────────────────────────────────── */
  const rig = new CameraRig(canvas);
  const moveSeconds = () => (useDemo.getState().reducedMotion ? 0.2 : 0.9);

  let firstFrameLogged = false;
  let lastFrameMs = 0;
  const logPerf = (reason: string) => {
    console.info('[ree-demo]', reason, {
      frameMs: Number(lastFrameMs.toFixed(2)),
      triangles: renderer.info.render.triangles,
      drawCalls: renderer.info.render.calls,
    });
  };
  let pendingPerfLog: string | null = null;

  const onView = (view: ViewState, prev: ViewState) => {
    // A swap reversing, or the same module refocused, is not a camera move.
    if (view.kind === prev.kind && focusedModuleId(view) === focusedModuleId(prev)) return;
    if (view.kind === 'loading') return;
    useDemo.getState().setTransitioning(true);
    rig.goTo(view, indexOf, moveSeconds(), () => {
      useDemo.getState().setTransitioning(false);
      pendingPerfLog = `view ${view.kind}`;
    });
  };

  const unsubscribe = useDemo.subscribe((s, prev) => {
    if (s.view !== prev.view) onView(s.view, prev.view);
    if (s.theme !== prev.theme) {
      (scene.background as THREE.Color).set(s.theme === 'light' ? SCENE_COLORS.backdropLight : SCENE_COLORS.backdropDark);
    }
  });

  /* ── sizing ─────────────────────────────────────────── */
  let portrait = false;
  const resize = () => {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    const nowPortrait = w < 768;
    const changed = nowPortrait !== portrait;
    portrait = nowPortrait;
    rig.setAspect(w / h, portrait);
    const view = useDemo.getState().view;
    if (changed && !rig.tweening && (view.kind === 'overview' || view.kind === 'exploded')) {
      rig.goTo(view, indexOf, moveSeconds(), () => {});
    }
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  resize();

  /* ── pointer ────────────────────────────────────────── */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let pointerInside = false;
  let pointerType = 'mouse';
  let down: { x: number; y: number; t: number; moved: boolean } | null = null;
  let longPressTimer = 0;
  let longPressFired = false;
  let ringDrag: { x: number } | null = null;
  const bayBox = new THREE.Box3();
  const bayHit = new THREE.Vector3();

  const setNdc = (clientX: number, clientY: number) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  };

  /** The one bay-box raycast: nearest module whose envelope the ray enters. */
  const hitBay = (): string | null => {
    raycaster.setFromCamera(ndc, rig.camera);
    let best: string | null = null;
    let bestD = Infinity;
    const p = bayHit;
    for (const m of modules) {
      bayBox.min.copy(m.root.position).add(BAY_MIN);
      bayBox.max.copy(m.root.position).add(BAY_MAX);
      if (raycaster.ray.intersectBox(bayBox, p)) {
        const d = p.distanceToSquared(raycaster.ray.origin);
        if (d < bestD) {
          bestD = d;
          best = m.spec.id;
        }
      }
    }
    return best;
  };

  const blocked = () => rig.tweening || useDemo.getState().transitioning;

  const onPointerDown = (e: PointerEvent) => {
    pointerType = e.pointerType;
    setNdc(e.clientX, e.clientY);
    if (blocked()) return;
    down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
    longPressFired = false;
    if (ring.visible) {
      raycaster.setFromCamera(ndc, rig.camera);
      if (raycaster.intersectObject(ring).length > 0) {
        ringDrag = { x: e.clientX };
        rig.controls.enabled = false;
        return;
      }
    }
    if (e.pointerType === 'touch') {
      window.clearTimeout(longPressTimer);
      longPressTimer = window.setTimeout(() => {
        if (!down || down.moved || blocked()) return;
        const id = hitBay();
        if (id) {
          longPressFired = true;
          useDemo.getState().dispatch({ type: 'FOCUS', moduleId: id });
        }
      }, LONG_PRESS_MS);
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    pointerType = e.pointerType;
    pointerInside = true;
    setNdc(e.clientX, e.clientY);
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > CLICK_SLOP_PX) down.moved = true;
    if (ringDrag) {
      const view = useDemo.getState().view;
      const i = view.kind === 'module-focus' ? indexOf(view.moduleId) : null;
      if (i !== null) anims[i].spin += (e.clientX - ringDrag.x) * 0.012;
      ringDrag.x = e.clientX;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    window.clearTimeout(longPressTimer);
    if (ringDrag) {
      ringDrag = null;
      rig.controls.enabled = !rig.tweening && !rig.inCinematic;
      down = null;
      return;
    }
    const d = down;
    down = null;
    if (!d || d.moved || longPressFired || blocked()) return;
    setNdc(e.clientX, e.clientY);
    const s = useDemo.getState();
    const id = hitBay();
    if (s.view.kind === 'cinematic') {
      s.dispatch(id ? { type: 'FOCUS', moduleId: id } : { type: 'OVERVIEW' });
      return;
    }
    if (id) s.dispatch({ type: 'FOCUS', moduleId: id });
    else if (s.view.kind === 'module-focus') s.dispatch({ type: 'OVERVIEW' });
  };

  const onPointerLeave = () => {
    pointerInside = false;
    const s = useDemo.getState();
    if (s.hoveredModule) s.setHoveredModule(null);
    if (s.hoveredPart) s.setHoveredPart(null);
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointerleave', onPointerLeave);

  /* ── tier ───────────────────────────────────────────── */
  const applyReduced = () => {
    tier = 'reduced';
    renderer.shadowMap.enabled = false;
    sun.castShadow = false;
    addFocalLights('reduced');
    const flat = new THREE.MeshStandardMaterial({
      color: MATERIAL_SPEC.glass.color,
      metalness: MATERIAL_SPEC.glass.metalness,
      roughness: MATERIAL_SPEC.glass.roughness,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    for (const m of modules) m.setGlass(flat);
    mats.glass.dispose();
    mats = { ...mats, glass: flat };
    scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((x) => (x.needsUpdate = true));
      else if (mat) mat.needsUpdate = true;
    });
  };
  let tierFrames = 0;
  let tierElapsed = 0;
  let tierDecided = tier !== 'full';

  /* ── per-frame state ────────────────────────────────── */
  let explodeRaw = 0;
  let swapP = 0;
  let swapModule: string | null = null;
  let swapEndSent = false;
  let idleClock = 0;
  const warnedParts = new Set<string>();
  const tmp = new THREE.Vector3();
  const partBox = new THREE.Box3();

  const project = (world: THREE.Vector3): ScreenPoint => {
    tmp.copy(world).project(rig.camera);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return {
      x: (tmp.x * 0.5 + 0.5) * w,
      y: (-tmp.y * 0.5 + 0.5) * h,
      visible: tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1,
    };
  };

  const variantLabel = (s: DemoState, id: string): string => {
    const spec = getModule(id);
    if (id === 'M04') return `${s.loadedCassetteId} · ${spec.variants.find((v) => v.id === s.variantByModule.M04)?.label ?? ''}`;
    return spec.variants.find((v) => v.id === s.variantByModule[id])?.label ?? '';
  };

  let raf = 0;
  let last = performance.now();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const frameStart = performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const s = useDemo.getState();
    const view = s.view;
    const reduced = s.reducedMotion;
    const snap = getSnapshot(s);
    const runT = drawTime(s);
    if (!s.run) idleClock += dt;

    const focusedId = focusedModuleId(view);
    const effective = getCassette(s.previewCassetteId ?? s.loadedCassetteId) ?? AVAILABLE_CASSETTES[0];
    const advisory = getAdvisory(s);

    /* exploded */
    const explodeTarget = view.kind === 'exploded' ? 1 : 0;
    explodeRaw = reduced ? explodeTarget : approach(explodeRaw, explodeTarget, 1 / EXPLODE_SECONDS, dt);
    const explode = explodeTarget === 1 ? overshoot(explodeRaw) : cubicInOut(explodeRaw);

    /* swap timeline */
    if (view.kind === 'swap') {
      if (swapModule !== view.moduleId) {
        swapModule = view.moduleId;
        swapP = 0;
        swapEndSent = false;
      }
      const dir = view.direction === 'forward' ? 1 : -1;
      swapP = Math.min(1, Math.max(0, swapP + (dir * dt) / SWAP_SECONDS));
      if (!swapEndSent && ((dir === 1 && swapP >= 1) || (dir === -1 && swapP <= 0))) {
        swapEndSent = true;
        s.dispatch({ type: 'SWAP_END' });
      }
    } else {
      swapModule = null;
      swapP = 0;
    }
    const st = swapP * SWAP_SECONDS;
    const swapBeats = {
      valve: st < 1.95 ? windowed(st, 0, 0.3) : 1 - windowed(st, 1.95, 0.45),
      collar: st < 1.95 ? windowed(st, 0.3, 0.25) : 1 - windowed(st, 1.95, 0.45),
      lift: st < 1.95 ? 0.08 * cubicInOut(windowed(st, 0.55, 0.2)) : 0.08 * (1 - cubicInOut(windowed(st, 1.95, 0.45))),
      slide: st < 1.25 ? 1.2 * cubicInOut(windowed(st, 0.75, 0.5)) : 1.2 * (1 - cubicInOut(windowed(st, 1.25, 0.7))),
      opacity: st < 1.25 ? lerp(1, 0.3, windowed(st, 0.75, 0.5)) : lerp(0.3, 1, windowed(st, 1.25, 0.7)),
    };
    const swapIncoming = view.kind === 'swap' && view.direction === 'forward' && st >= 1.25;

    /* hover: the one raycast this frame */
    const canHover = pointerInside && pointerType !== 'touch' && !blocked() && view.kind !== 'cinematic' && !ringDrag && !down;
    const focusedShell = view.kind === 'module-focus' ? modules[indexOf(view.moduleId) ?? -1] : undefined;
    if (canHover && focusedShell && focusedShell.internals && anims[focusedShell.index].focus >= 1) {
      raycaster.setFromCamera(ndc, rig.camera);
      const hit = raycaster.intersectObjects(focusedShell.partObjects, true)[0];
      const partId = hit ? focusedShell.partOf(hit.object) : null;
      const cur = s.hoveredPart;
      if ((cur?.partId ?? null) !== partId || (partId && cur?.moduleId !== focusedShell.spec.id)) {
        s.setHoveredPart(partId ? { moduleId: focusedShell.spec.id, partId } : null);
      }
      if (s.hoveredModule) s.setHoveredModule(null);
    } else if (canHover && view.kind !== 'module-focus' && view.kind !== 'swap') {
      const id = hitBay();
      if (id !== s.hoveredModule) s.setHoveredModule(id);
    } else if (!pointerInside || pointerType === 'touch') {
      if (s.hoveredModule) s.setHoveredModule(null);
      if (s.hoveredPart) s.setHoveredPart(null);
    }
    const hoveredModule = useDemo.getState().hoveredModule;

    /* modules */
    const rate = 1 / (reduced ? 0.2 : 0.9);
    const ctxBase = {
      snap,
      time: runT ?? idleClock,
      cassette: effective,
      receivers: effective.resolution === 'element' ? 1 : Number(s.controlValues['M06.cuts']) || 4,
      loops: snap?.activeLoops ?? [],
      reducedMotion: reduced,
    };
    modules.forEach((m, i) => {
      const a = anims[i];
      const id = m.spec.id;
      const isFocused = id === focusedId;
      a.focus = approach(a.focus, isFocused ? 1 : 0, rate, dt);
      a.dim = approach(a.dim, focusedId && !isFocused ? 1 : 0, rate, dt);
      a.hover = approach(a.hover, hoveredModule === id && pointerType !== 'touch' ? 1 : 0, 1 / HOVER_SECONDS, dt);
      if (!isFocused) a.spin = approach(a.spin, 0, 3, dt);
      const fE = cubicInOut(a.focus);
      const dE = cubicInOut(a.dim);
      const swapping = swapModule === id;

      // Position: home + exploded offset + hover lift + swap lift and slide.
      const e = explode;
      const ex = portrait ? 0 : (0.35 + i * 0.05) * e;
      const ey = portrait ? (0.35 + i * 0.05 + 0.15) * e : 0.15 * e;
      m.root.position.set(
        m.home.x,
        m.home.y + ey + HOVER_LIFT * cubicInOut(a.hover) + (swapping ? swapBeats.lift : 0),
        m.home.z + ex + (swapping ? swapBeats.slide : 0),
      );
      m.inner.rotation.y = a.spin;

      // Drill-down: build on first focus, show internals while any focus remains.
      if (isFocused) m.ensureInternals();
      m.setInternalsVisible(a.focus > 0);
      m.setGlassVisible(a.focus < 0.5);
      const front = m.root.position.z + HOUSING.depth / 2;
      m.clipPlane.constant = a.focus > 0 ? lerp(front + 0.02, m.root.position.z, fE) : 1000;

      const bypassed =
        (id === 'M02' && s.variantByModule.M02 === 'bypass') || (id === 'M06' && effective.resolution === 'element');
      m.apply({
        housingOpacity: lerp(1, 0.12, fE) * lerp(1, 0.35, dE),
        trimOpacity: lerp(1, 0.35, dE),
        desaturate: dE * 0.7,
        bypassed: bypassed && !isFocused,
        swapOpacity: swapping ? swapBeats.opacity : 1,
      });

      // Status lamp: shape and colour.
      let lamp: LampState = bypassed ? 'bypassed' : 'idle';
      if (swapping) lamp = st < 1.95 ? 'attention' : 'running';
      else if (advisory && id === 'M04') lamp = 'attention';
      else if (snap && !snap.finished && snap.moduleId === id) lamp = 'running';
      m.setLamp(lamp);

      if (id === 'M04') {
        const incoming = swapping && swapIncoming && view.kind === 'swap' ? view.incomingCassetteId : null;
        m.setPlate(incoming ?? s.loadedCassetteId);
      }

      if (m.internals && m.internals.group.visible) {
        const ctx: InternalsContext = { ...ctxBase, variantId: s.variantByModule[id] ?? '' };
        m.updateInternals(ctx);
      }

      const pose = portPoses[i];
      pose.valve = swapping ? swapBeats.valve : 0;
      pose.collar = swapping ? swapBeats.collar : 0;
    });
    ports.update(portPoses);

    /* orbit ring under the focused bay module */
    const ringIndex = view.kind === 'module-focus' ? indexOf(view.moduleId) : null;
    ring.visible = ringIndex !== null && !rig.tweening;
    if (ringIndex !== null) ring.position.set(modules[ringIndex].home.x, 0.012, MODULE_Z);

    /* streams */
    const flows = snap ? flowsAt(snap, s.variantByModule.M02 === 'bypass') : [];
    streams.update(flows, runT ?? 0, reduced, snap?.activeLoops ?? []);

    /* camera */
    rig.update(dt);

    renderer.render(scene, rig.camera);
    lastFrameMs = performance.now() - frameStart;

    /* overlay */
    const showLabels = view.kind === 'overview' || view.kind === 'exploded';
    modules.forEach((m, i) => {
      const id = m.spec.id;
      const bypassed =
        (id === 'M02' && s.variantByModule.M02 === 'bypass') || (id === 'M06' && effective.resolution === 'element');
      const bypassText = id === 'M02' ? UI.panel.bypassedVariant : UI.panel.bypassed;
      if (showLabels && view.kind === 'exploded' && explodeRaw > 0.6) {
        overlay.setLabel(i, {
          kind: 'exploded',
          id,
          name: m.spec.name,
          variant: bypassed ? bypassText : variantLabel(s, id),
          at: project(tmp.copy(m.root.position).setY(m.root.position.y + HOUSING.height + 0.05)),
          lift: 24 + (i % 3) * 30,
        });
      } else if (showLabels && bypassed) {
        overlay.setLabel(i, {
          kind: 'bypass',
          id,
          name: m.spec.name,
          variant: bypassText,
          at: project(tmp.copy(m.root.position).setY(m.root.position.y + HOUSING.height + 0.05)),
          lift: 22,
        });
      } else overlay.setLabel(i, null);
    });

    const chipIndex = hoveredModule && showLabels ? indexOf(hoveredModule) : null;
    if (chipIndex !== null && explodeRaw < 0.6) {
      const m = modules[chipIndex];
      overlay.setChip({
        id: m.spec.id,
        name: m.spec.name,
        at: project(tmp.copy(m.root.position).setY(m.root.position.y + HOUSING.height + 0.08)),
      });
    } else overlay.setChip(null);

    const hp = useDemo.getState().hoveredPart;
    const partShell = hp ? modules[indexOf(hp.moduleId) ?? -1] : undefined;
    const part = hp && partShell ? partShell.spec.internals.find((p) => p.id === hp.partId) : undefined;
    const partObject = hp && partShell ? partShell.partObjects.find((o) => partShell.partOf(o) === hp.partId) : undefined;
    if (hp && partShell && part && partObject && view.kind === 'module-focus') {
      if (part.note === null && !warnedParts.has(`${hp.moduleId}.${hp.partId}`)) {
        warnedParts.add(`${hp.moduleId}.${hp.partId}`);
        console.warn(`[SPEC-GAP] part-note ${hp.moduleId}.${hp.partId}`);
      }
      partBox.setFromObject(partObject);
      overlay.setCallout({
        name: part.name,
        note: part.note,
        module: `${partShell.spec.id} ${partShell.spec.name}`,
        at: project(partBox.getCenter(tmp)),
      });
    } else overlay.setCallout(null);

    overlay.setAnchor(
      `${m10.id} ${m10.name}`,
      view.kind === 'cinematic' ? null : project(tmp.set(CABINET.x, CABINET.height + 0.12, CABINET.z)),
    );

    /* first frame, perf logging, tier window */
    if (!firstFrameLogged) {
      firstFrameLogged = true;
      logPerf('first frame (internals hidden)');
      if (s.view.kind === 'loading') s.dispatch({ type: 'LOADED' });
    } else if (pendingPerfLog) {
      logPerf(pendingPerfLog);
      pendingPerfLog = null;
    }
    if (!tierDecided) {
      tierFrames++;
      tierElapsed += dt;
      if (tierElapsed >= TIER_WINDOW_S) {
        tierDecided = true;
        const fps = tierFrames / tierElapsed;
        if (fps < TIER_MIN_FPS && tier === 'full') {
          console.info('[ree-demo] tier: reduced', { fps: Number(fps.toFixed(1)) });
          applyReduced();
          useDemo.getState().setTier('reduced');
        }
      }
    }
  };
  raf = requestAnimationFrame(frame);

  return {
    pickModule(clientX, clientY) {
      setNdc(clientX, clientY);
      return hitBay();
    },
    dispose() {
      cancelAnimationFrame(raf);
      window.clearTimeout(longPressTimer);
      unsubscribe();
      resizeObserver.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      rig.dispose();
      for (const m of modules) m.dispose();
      ports.dispose();
      streams.dispose();
      overlay.dispose();
      const seen = new Set<THREE.Material>();
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.geometry.dispose();
        const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const mat of list) {
          if (seen.has(mat)) continue;
          seen.add(mat);
          mat.dispose();
        }
      });
      for (const mat of Object.values(mats)) (mat as THREE.Material).dispose();
      chassis.deckMaterial.dispose();
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      const st = useDemo.getState();
      st.setTransitioning(false);
      st.setHoveredModule(null);
      st.setHoveredPart(null);
    },
  };
}
