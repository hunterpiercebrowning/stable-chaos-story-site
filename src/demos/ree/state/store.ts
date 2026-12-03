import { create } from 'zustand';
import { AVAILABLE_CASSETTES, getCassette } from '../content/cassettes';
import { FEEDSTOCKS, getFeedstock } from '../content/feedstocks';
import { MODULES } from '../content/modules';
import type { CassetteManifest, FactId } from '../content/types';
import { UI } from '../content/ui';
import { specGap } from '../sim/gaps';
import { computeLedger, LEDGER_DEFAULTS, type Ledger } from '../sim/ledger';
import { buildSchedule, nextStageStart, sample, type RunConfig, type Schedule, type SecondPass, type Snapshot } from '../sim/timeline';
import { assertLoadable, reportInvariant } from './invariants';
import { focusedModuleId, viewReducer, type ViewAction, type ViewState } from './machine';

/**
 * The one store (spec section 11). The view machine is a reducer inside it;
 * the run is a clock plus the few decisions the timeline is built from, so
 * every animated value is derived, never stored.
 */

export type Speed = 0.5 | 1 | 2 | 4;
export const SPEEDS: readonly Speed[] = [0.5, 1, 2, 4];

export interface RunState {
  clockSeconds: number;
  speed: Speed;
  playing: boolean;
  secondPass: SecondPass;
}

export type Tier = 'full' | 'reduced' | 'static';
export type ControlValue = string | number | boolean;

export interface Toast {
  key: number;
  text: string;
}

export interface DemoState {
  view: ViewState;
  run: RunState | null;
  selectedFeedstockId: string;
  loadedCassetteId: string;
  variantByModule: Record<string, string>;
  /** Keyed `<module>.<control>`, plus `ledger.*` and `sizing.*` for the HUD sliders. */
  controlValues: Record<string, ControlValue>;
  uiHidden: boolean;
  /** `null` facts lists all 22; otherwise the facts cited on the current panel. */
  sourcesDrawer: { open: boolean; factIds: FactId[] | null; highlight: FactId | null };
  cassetteDrawer: { open: boolean; selectedId: string };
  helpOpen: boolean;
  /** A roadmap cassette whose "slot filled" preview is on. Never loadable. */
  previewCassetteId: string | null;
  /** Committed regeneration cycles per cassette, from completed runs. */
  cassetteCycles: Record<string, number>;
  toast: Toast | null;
  theme: 'dark' | 'light';
  tier: Tier;
  reducedMotion: boolean;
  /** True while the camera tweens; the canvas ignores pointer input. */
  transitioning: boolean;
  /** The part under the pointer in module focus, for the callout. */
  hoveredPart: { moduleId: string; partId: string } | null;
  hoveredModule: string | null;

  dispatch: (action: ViewAction) => void;
  setFeedstock: (id: string) => void;
  setControl: (key: string, value: ControlValue) => void;
  /** A variant change from the panel: animates as a swap when the 3D scene is up. */
  requestVariant: (moduleId: string, variantId: string) => void;
  /** Load a cassette into M04 (swap animation when the scene is up). */
  requestCassette: (id: string) => void;
  commitSwap: () => void;
  openSources: (factIds: FactId[] | null, highlight?: FactId | null) => void;
  closeSources: () => void;
  openDrawer: (selectedId?: string) => void;
  closeDrawer: () => void;
  selectDrawerCassette: (id: string) => void;
  togglePreview: (id: string) => void;
  setHelp: (open: boolean) => void;
  toggleUi: () => void;
  showToast: (text: string) => void;
  setTheme: (theme: 'dark' | 'light') => void;
  setTier: (tier: Tier) => void;
  setTransitioning: (v: boolean) => void;
  setHoveredPart: (p: { moduleId: string; partId: string } | null) => void;
  setHoveredModule: (id: string | null) => void;

  startRun: () => void;
  togglePlay: () => void;
  stepStage: () => void;
  resetRun: () => void;
  setSpeed: (speed: Speed) => void;
  scrubTo: (t: number) => void;
  decideSecondPass: (accept: boolean) => void;
}

/* ── defaults ─────────────────────────────────────────── */

function defaultVariants(cassette: CassetteManifest): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of MODULES) if (m.variants.length > 0) out[m.id] = m.variants[0].id;
  out.M04 = cassette.format;
  // M05's variant tracks its stringency slider: medium by default.
  out.M05 = 'medium';
  return out;
}

function defaultControls(): Record<string, ControlValue> {
  const out: Record<string, ControlValue> = {};
  for (const m of MODULES) {
    for (const c of m.controls) if (c.id !== 'variant') out[`${m.id}.${c.id}`] = c.defaultValue;
  }
  out['ledger.leach'] = LEDGER_DEFAULTS.leachRecovery;
  out['ledger.capture'] = LEDGER_DEFAULTS.captureEfficiency;
  out['ledger.desorption'] = LEDGER_DEFAULTS.desorptionEfficiency;
  // Spec section 2: derived for the demo, not sourced.
  out['sizing.rate'] = 115;
  out['sizing.cycle'] = 4;
  out['sizing.capacity'] = 5;
  return out;
}

const STRINGENCY_VARIANTS = ['low', 'medium', 'high'] as const;

const THEME_KEY = 'ree-demo-theme';
function readTheme(): 'dark' | 'light' {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const defaultCassette = AVAILABLE_CASSETTES[0];

/* ── the run clock ────────────────────────────────────── */

let raf = 0;
let lastFrame = 0;

/* ── store ────────────────────────────────────────────── */

export const useDemo = create<DemoState>()((set, get) => {
  const tick = (now: number) => {
    const s = get();
    if (!s.run || !s.run.playing) {
      raf = 0;
      return;
    }
    const dt = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const schedule = getSchedule(s);
    const clock = Math.min(schedule.total, s.run.clockSeconds + dt * s.run.speed);
    const done = clock >= schedule.total;
    set({ run: { ...s.run, clockSeconds: clock, playing: !done } });
    raf = done ? 0 : requestAnimationFrame(tick);
  };

  const startTicker = () => {
    if (raf || typeof requestAnimationFrame !== 'function') return;
    lastFrame = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const stopTicker = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };

  /** Folds this run's regeneration into the cassette's committed count. */
  const commitCycle = (s: DemoState): Record<string, number> => {
    if (!s.run) return s.cassetteCycles;
    const snap = sample(getSchedule(s), s.run.clockSeconds);
    if (!snap.counterIncremented) return s.cassetteCycles;
    return { ...s.cassetteCycles, [s.loadedCassetteId]: (s.cassetteCycles[s.loadedCassetteId] ?? 0) + 1 };
  };

  const applyCassette = (id: string) => {
    const c = getCassette(id);
    if (!c) return;
    assertLoadable(c);
    if (c.status !== 'available') return;
    set((s) => ({ loadedCassetteId: id, variantByModule: { ...s.variantByModule, M04: c.format } }));
  };

  return {
    view: { kind: 'loading' },
    run: null,
    selectedFeedstockId: FEEDSTOCKS[0].id,
    loadedCassetteId: defaultCassette.id,
    variantByModule: defaultVariants(defaultCassette),
    controlValues: defaultControls(),
    uiHidden: false,
    sourcesDrawer: { open: false, factIds: null, highlight: null },
    cassetteDrawer: { open: false, selectedId: defaultCassette.id },
    helpOpen: false,
    previewCassetteId: null,
    cassetteCycles: {},
    toast: null,
    theme: readTheme(),
    tier: 'full',
    reducedMotion: prefersReducedMotion(),
    transitioning: false,
    hoveredPart: null,
    hoveredModule: null,

    dispatch: (action) => {
      const s = get();
      const next = viewReducer(s.view, action);
      if (next === s.view) return;
      // A swap that ran forward to its end commits the incoming variant or cassette.
      if (action.type === 'SWAP_END' && s.view.kind === 'swap' && s.view.direction === 'forward') get().commitSwap();
      set({ view: next, hoveredPart: null });
    },

    setFeedstock: (id) => set({ selectedFeedstockId: getFeedstock(id).id }),

    setControl: (key, value) => {
      set((s) => {
        const controlValues = { ...s.controlValues, [key]: value };
        if (key === 'M05.stringency') {
          const v = STRINGENCY_VARIANTS[Math.max(0, Math.min(2, Number(value) - 1))];
          return { controlValues, variantByModule: { ...s.variantByModule, M05: v } };
        }
        if (key === 'M09.routing' && s.run && s.run.secondPass === 'pending' && value === 'second-pass') {
          return { controlValues, run: { ...s.run, secondPass: 'accepted' } };
        }
        return { controlValues };
      });
    },

    requestVariant: (moduleId, variantId) => {
      const s = get();
      if (s.variantByModule[moduleId] === variantId) return;
      if (moduleId === 'M04') {
        // M04's format follows the cassette: pick the first catalogue cassette in that format.
        const c = AVAILABLE_CASSETTES.find((x) => x.format === variantId);
        if (c) get().requestCassette(c.id);
        return;
      }
      if (moduleId === 'M05') {
        const i = STRINGENCY_VARIANTS.indexOf(variantId as (typeof STRINGENCY_VARIANTS)[number]);
        if (i >= 0) get().setControl('M05.stringency', i + 1);
      }
      if (s.tier === 'static' || s.reducedMotion) {
        set({ variantByModule: { ...s.variantByModule, [moduleId]: variantId } });
        return;
      }
      if (focusedModuleId(s.view) !== moduleId) get().dispatch({ type: 'FOCUS', moduleId });
      get().dispatch({ type: 'SWAP', moduleId, incomingVariantId: variantId });
      // The swap was refused (another swap is running): apply directly.
      if (get().view.kind !== 'swap') set({ variantByModule: { ...get().variantByModule, [moduleId]: variantId } });
    },

    requestCassette: (id) => {
      const c = getCassette(id);
      if (!c) return;
      if (c.status !== 'available') {
        get().showToast(UI.drawerUi.toastNoBinder);
        return;
      }
      const s = get();
      if (s.loadedCassetteId === id) return;
      if (s.tier === 'static' || s.reducedMotion) {
        applyCassette(id);
        return;
      }
      if (focusedModuleId(s.view) !== 'M04') get().dispatch({ type: 'FOCUS', moduleId: 'M04' });
      get().dispatch({ type: 'SWAP', moduleId: 'M04', incomingCassetteId: id });
      if (get().view.kind !== 'swap') applyCassette(id);
    },

    commitSwap: () => {
      const v = get().view;
      if (v.kind !== 'swap') return;
      if (v.incomingCassetteId) applyCassette(v.incomingCassetteId);
      if (v.incomingVariantId) {
        set((s) => ({ variantByModule: { ...s.variantByModule, [v.moduleId]: v.incomingVariantId! } }));
      }
    },

    openSources: (factIds, highlight = null) => set({ sourcesDrawer: { open: true, factIds, highlight } }),
    closeSources: () => set((s) => ({ sourcesDrawer: { ...s.sourcesDrawer, open: false } })),
    openDrawer: (selectedId) =>
      set((s) => ({ cassetteDrawer: { open: true, selectedId: selectedId ?? s.loadedCassetteId } })),
    closeDrawer: () => set((s) => ({ cassetteDrawer: { ...s.cassetteDrawer, open: false } })),
    selectDrawerCassette: (id) => set((s) => ({ cassetteDrawer: { ...s.cassetteDrawer, selectedId: id } })),
    togglePreview: (id) => set((s) => ({ previewCassetteId: s.previewCassetteId === id ? null : id })),
    setHelp: (open) => set({ helpOpen: open }),
    toggleUi: () => set((s) => ({ uiHidden: !s.uiHidden })),
    showToast: (text) => set((s) => ({ toast: { key: (s.toast?.key ?? 0) + 1, text } })),
    setTheme: (theme) => {
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch {
        // Preferences are optional: the demo renders the same without storage.
      }
      set({ theme });
    },
    setTier: (tier) => set({ tier }),
    setTransitioning: (transitioning) => set({ transitioning }),
    setHoveredPart: (hoveredPart) => set({ hoveredPart }),
    setHoveredModule: (hoveredModule) => set({ hoveredModule }),

    startRun: () => {
      const s = get();
      set({
        run: {
          clockSeconds: 0,
          speed: s.run?.speed ?? 1,
          playing: true,
          secondPass: s.controlValues['M09.routing'] === 'second-pass' ? 'accepted' : 'pending',
        },
        cassetteCycles: commitCycle(s),
      });
      startTicker();
    },

    togglePlay: () => {
      const s = get();
      if (!s.run) return get().startRun();
      const schedule = getSchedule(s);
      if (s.run.clockSeconds >= schedule.total) return get().startRun();
      const playing = !s.run.playing;
      set({ run: { ...s.run, playing } });
      if (playing) startTicker();
      else stopTicker();
    },

    stepStage: () => {
      const s = get();
      if (!s.run) {
        set({ run: { clockSeconds: 0, speed: 1, playing: false, secondPass: 'pending' } });
        return;
      }
      stopTicker();
      const t = nextStageStart(getSchedule(s), s.run.clockSeconds);
      set({ run: { ...s.run, clockSeconds: t, playing: false } });
    },

    resetRun: () => {
      stopTicker();
      const s = get();
      set({ run: null, cassetteCycles: commitCycle(s) });
    },

    setSpeed: (speed) => {
      const s = get();
      // Speed changes never touch the clock.
      if (s.run) set({ run: { ...s.run, speed } });
    },

    scrubTo: (t) => {
      const s = get();
      const schedule = getSchedule(s);
      const clock = Math.max(0, Math.min(schedule.total, t));
      if (!s.run) {
        set({ run: { clockSeconds: clock, speed: 1, playing: false, secondPass: 'pending' } });
        return;
      }
      set({ run: { ...s.run, clockSeconds: clock } });
    },

    decideSecondPass: (accept) => {
      const s = get();
      if (!s.run) return;
      set({ run: { ...s.run, secondPass: accept ? 'accepted' : 'declined' } });
      if (accept && !s.run.playing) {
        set({ run: { ...get().run!, playing: true } });
        startTicker();
      }
    },
  };
});

/* ── derived state ────────────────────────────────────── */

export function runConfig(s: DemoState): RunConfig {
  const cassette = getCassette(s.previewCassetteId ?? s.loadedCassetteId) ?? defaultCassette;
  return {
    leachBypassed: s.variantByModule.M02 === 'bypass',
    resolution: cassette.resolution,
    cuts: Number(s.controlValues['M06.cuts']),
    purityTarget: Number(s.controlValues['M06.purity-target']),
    leadLag: Boolean(s.controlValues['M04.lead-lag']),
    reagentRecovery: s.variantByModule.M09 !== 'none',
    secondPass: s.run?.secondPass ?? 'pending',
  };
}

let scheduleKey = '';
let scheduleMemo: Schedule | null = null;

/** The run schedule for the current configuration, memoised on its inputs. */
export function getSchedule(s: DemoState): Schedule {
  const config = runConfig(s);
  const key = JSON.stringify(config);
  if (key !== scheduleKey || !scheduleMemo) {
    scheduleKey = key;
    scheduleMemo = buildSchedule(config);
  }
  return scheduleMemo;
}

/**
 * The time animations are drawn at. Under reduced motion the run advances
 * stage by stage with no interpolation: each stage shows its settled state.
 */
export function drawTime(s: DemoState): number | null {
  if (!s.run) return null;
  if (!s.reducedMotion) return s.run.clockSeconds;
  const schedule = getSchedule(s);
  const t = s.run.clockSeconds;
  const seg = [...schedule.segments].reverse().find((x) => t >= x.start) ?? schedule.segments[0];
  return Math.min(schedule.total, seg.start + seg.duration - 1e-3);
}

let snapSchedule: Schedule | null = null;
let snapTime = NaN;
let snapMemo: Snapshot | null = null;

/** The snapshot at the draw time, memoised so React selectors see a stable object between ticks. */
export function getSnapshot(s: DemoState): Snapshot | null {
  const t = drawTime(s);
  if (t === null) return null;
  const schedule = getSchedule(s);
  if (schedule !== snapSchedule || t !== snapTime || !snapMemo) {
    snapSchedule = schedule;
    snapTime = t;
    snapMemo = sample(schedule, t);
  }
  return snapMemo;
}

let ledgerKey = '';
let ledgerMemo: Ledger | null = null;

export function getLedger(s: DemoState): Ledger {
  const inputs = {
    leachRecovery: Number(s.controlValues['ledger.leach']),
    captureEfficiency: Number(s.controlValues['ledger.capture']),
    desorptionEfficiency: Number(s.controlValues['ledger.desorption']),
    cuts: Number(s.controlValues['M06.cuts']),
    leachBypassed: s.variantByModule.M02 === 'bypass',
    secondPass: s.run?.secondPass === 'accepted',
  };
  const key = JSON.stringify(inputs);
  if (key !== ledgerKey || !ledgerMemo) {
    ledgerKey = key;
    ledgerMemo = computeLedger(inputs);
    if (!ledgerMemo.balance.closed) reportInvariant(`ledger does not close: discrepancy ${ledgerMemo.balance.discrepancy}`);
  }
  return ledgerMemo;
}

/**
 * Contract mismatch (spec section 3, rule 4): a feedstock target the loaded
 * cassette cannot resolve. The spec gives no feed compositions, so there is
 * nothing to compare yet; the check runs and logs the gap once.
 */
export function getAdvisory(s: DemoState): { cassetteId: string } | null {
  const feed = getFeedstock(s.selectedFeedstockId);
  if (feed.composition.length === 0) return specGap('feedstock.composition');
  const cassette = getCassette(s.loadedCassetteId);
  if (!cassette) return null;
  const unresolved = feed.composition.some((c) => !cassette.targets.includes(c.species) && !cassette.passthrough.includes(c.species));
  if (!unresolved) return null;
  const alt = AVAILABLE_CASSETTES.find((c) => feed.composition.every((x) => c.targets.includes(x.species) || c.passthrough.includes(x.species)));
  return alt ? { cassetteId: alt.id } : null;
}

/** For tests and the fallback: reset the clock loop without React. */
export function stopRunClock() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
}
