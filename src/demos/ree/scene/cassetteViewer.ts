import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CassetteManifest } from '../content/types';
import { buildCassetteMesh, disposeCassetteMesh } from './cassette';
import { createMaterials } from './materials';

/**
 * The cassette drawer's small 3D viewer: one cassette at a time, idling round
 * slowly (still under reduced motion) and spun by dragging. It owns its own
 * renderer, so it throws when WebGL is unavailable and the drawer hides it.
 */

export interface CassetteViewer {
  show(manifest: CassetteManifest): void;
  setTheme(theme: 'dark' | 'light'): void;
  dispose(): void;
}

const IDLE_RATE = 0.35;

export function createCassetteViewer(canvas: HTMLCanvasElement): CassetteViewer {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  if (!renderer.getContext()) throw new Error('[ree-demo] cassette viewer: no WebGL context');
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  scene.environment = envTarget.texture;
  room.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 10);
  camera.position.set(0.28, 0.2, 1.05);
  camera.lookAt(0, 0, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(1, 2, 1.5);
  scene.add(key);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 0.4);
  scene.add(hemi);

  const materials = createMaterials(false);
  const pivot = new THREE.Group();
  scene.add(pivot);
  let current: THREE.Group | null = null;

  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let spinY = 0.5;
  let tiltX = 0.12;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;

  const onDown = (e: PointerEvent) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    spinY += (e.clientX - lastX) * 0.012;
    tiltX = Math.max(-0.6, Math.min(0.6, tiltX + (e.clientY - lastY) * 0.008));
    lastX = e.clientX;
    lastY = e.clientY;
  };
  const onUp = (e: PointerEvent) => {
    dragging = false;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.style.touchAction = 'none';

  const resize = () => {
    const w = Math.max(1, canvas.clientWidth);
    const h = Math.max(1, canvas.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  let raf = 0;
  let last = performance.now();
  const frame = (now: number) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!dragging && !reduced) spinY += dt * IDLE_RATE;
    pivot.rotation.set(tiltX, spinY, 0);
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    show(manifest) {
      if (current) disposeCassetteMesh(current);
      current = buildCassetteMesh(materials, manifest);
      pivot.add(current);
    },
    setTheme(theme) {
      hemi.intensity = theme === 'light' ? 0.6 : 0.4;
      key.intensity = theme === 'light' ? 1.2 : 1.4;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      if (current) disposeCassetteMesh(current);
      current = null;
      for (const m of Object.values(materials)) m.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
