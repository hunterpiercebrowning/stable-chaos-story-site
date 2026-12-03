import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { Link } from 'react-router';
import { getCassette } from './content/cassettes';
import { FEEDSTOCKS } from './content/feedstocks';
import { BAY_MODULES, getModule } from './content/modules';
import { STAGES } from './content/stages';
import { UI } from './content/ui';
import { Schematic } from './fallback/Schematic';
import type { SceneHandle } from './scene/SceneRoot';
import { eventLabel, isAnnounced } from './sim/events';
import { assertContent } from './state/invariants';
import { focusedModuleId } from './state/machine';
import { getLedger, getSchedule, getSnapshot, useDemo, type Tier } from './state/store';
import { CASSETTE_MIME, CassetteDrawer, REJECT_EVENT } from './ui/Drawer';
import { HelpOverlay, ToastHost } from './ui/Help';
import { Hud } from './ui/Hud';
import { Glyph, LampShape } from './ui/icons';
import { Panel } from './ui/Panel';
import { SourcesDrawer } from './ui/Sources';
import { Transport } from './ui/Transport';
import './demo.css';

// The honesty gate and the other content invariants, checked once at load.
assertContent();

/** Where the demo was opened from: the Rare Earth Biomining focus card. */
const BACK_PATH = '/holdings/rare-earth-biomining';

/**
 * Picks the rendering tier once, at boot (spec section 11). No WebGL means
 * the SVG schematic; fewer than four logical cores means Reduced. The scene
 * may still step down to Reduced during its first three seconds if the frame
 * rate is low, and never changes tier after that.
 */
function detectTier(): Tier {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    if (!gl) return 'static';
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return 'static';
  }
  return (navigator.hardwareConcurrency ?? 8) < 4 ? 'reduced' : 'full';
}

/**
 * The interactive bioseparation demo: one page, five regions (top bar, left
 * rail, canvas, right panel, bottom transport) over a 3D scene or its SVG
 * schematic. All state lives in the demo store; this component only lays out
 * the chrome, owns the keyboard map and keeps the ARIA surfaces current.
 */
export function ReeDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SceneHandle | null>(null);
  const [dropHover, setDropHover] = useState(false);
  const narrow = useNarrow();

  const tier = useDemo((s) => s.tier);
  const theme = useDemo((s) => s.theme);
  const view = useDemo((s) => s.view);
  const uiHidden = useDemo((s) => s.uiHidden);
  const run = useDemo((s) => s.run);
  const transitioning = useDemo((s) => s.transitioning);
  const dispatch = useDemo((s) => s.dispatch);
  const focused = focusedModuleId(view);
  const panelModule = focused;

  // Boot: tier, then the scene (or the schematic), then Overview.
  useEffect(() => {
    const store = useDemo.getState();
    const initial = detectTier();
    store.setTier(initial);
    if (initial === 'static') {
      store.dispatch({ type: 'LOADED' });
      return;
    }
    let disposed = false;
    import('./scene/SceneRoot')
      .then(({ createScene }) => {
        if (disposed || !canvasRef.current || !overlayRef.current) return;
        try {
          sceneRef.current = createScene(canvasRef.current, overlayRef.current, { tier: initial });
        } catch (err) {
          console.warn('[ree-demo] WebGL scene unavailable, using the schematic', err);
          useDemo.getState().setTier('static');
        }
        useDemo.getState().dispatch({ type: 'LOADED' });
      })
      .catch(() => {
        useDemo.getState().setTier('static');
        useDemo.getState().dispatch({ type: 'LOADED' });
      });
    return () => {
      disposed = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Reduced motion follows the OS setting live.
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => useDemo.setState({ reducedMotion: mq.matches });
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const onKey = useCallback(
    (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
        if (e.key !== 'Escape') return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const s = useDemo.getState();
      const key = e.key;
      if (key >= '1' && key <= '9') {
        s.dispatch({ type: 'FOCUS', moduleId: BAY_MODULES[Number(key) - 1].id });
      } else if (key === 'x' || key === 'X') {
        s.dispatch({ type: 'TOGGLE_EXPLODED' });
      } else if (key === ' ') {
        if (target?.tagName === 'BUTTON') return;
        e.preventDefault();
        s.togglePlay();
      } else if (key === '.') {
        s.stepStage();
      } else if (key === 's' || key === 'S') {
        const id = focusedModuleId(s.view);
        if (id === 'M04') s.openDrawer();
        else if (id) document.getElementById('ree-variant-select')?.focus();
      } else if (key === 'Escape' || key === 'r' || key === 'R') {
        if (s.helpOpen) return s.setHelp(false);
        if (s.sourcesDrawer.open) return s.closeSources();
        if (s.cassetteDrawer.open) return s.closeDrawer();
        if (s.view.kind === 'swap') return s.dispatch({ type: 'SWAP_CANCEL' });
        s.dispatch({ type: 'OVERVIEW' });
      } else if (key === 'c' || key === 'C') {
        s.dispatch({ type: 'CINEMATIC' });
      } else if (key === '/') {
        e.preventDefault();
        s.toggleUi();
      } else if (key === '?') {
        s.setHelp(!s.helpOpen);
      }
    },
    [],
  );

  useEffect(() => {
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onKey]);

  // Cassettes dropped on the canvas load only onto M04; roadmap slots snap back.
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDropHover(false);
    const id = e.dataTransfer.getData(CASSETTE_MIME);
    if (!id) return;
    const target = sceneRef.current ? sceneRef.current.pickModule(e.clientX, e.clientY) : 'M04';
    if (target !== 'M04') return;
    const c = getCassette(id);
    if (!c || c.status !== 'available') {
      window.dispatchEvent(new CustomEvent(REJECT_EVENT, { detail: id }));
      useDemo.getState().showToast(UI.drawerUi.toastNoBinder);
      return;
    }
    useDemo.getState().requestCassette(id);
  };

  const webgl = tier !== 'static';

  return (
    <div
      className="ree-demo"
      data-theme={theme}
      data-tier={tier}
      data-ui-hidden={uiHidden ? 'true' : undefined}
      data-panel={panelModule ? 'open' : undefined}
      data-run={run ? 'true' : undefined}
    >
      <TopBar />
      <Rail />

      <main
        className="ree-stage"
        data-drop={dropHover ? 'true' : undefined}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes(CASSETTE_MIME)) {
            e.preventDefault();
            setDropHover(true);
          }
        }}
        onDragLeave={() => setDropHover(false)}
        onDrop={onDrop}
      >
        {webgl ? (
          <>
            <CanvasLabel />
            <canvas
              ref={canvasRef}
              className="ree-canvas"
              data-transitioning={transitioning ? 'true' : undefined}
              tabIndex={-1}
            />
            <div ref={overlayRef} className="ree-overlay" />
          </>
        ) : (
          <Schematic />
        )}
        {view.kind === 'loading' ? <div className="ree-loading">{UI.loading}</div> : null}
        <div className="ree-hud-wrap">
          <Hud key={focused || narrow ? 'compact' : 'full'} compact={focused !== null || narrow} />
        </div>
        <SwapBar />
      </main>

      {panelModule ? (
        <Panel
          key={panelModule}
          moduleId={panelModule}
          onClose={() => dispatch({ type: 'OVERVIEW' })}
        />
      ) : null}

      {run || !webgl ? (
        <div className="ree-transport-wrap">
          <Transport stepper={!webgl} />
        </div>
      ) : null}

      <footer className="ree-footer">{UI.footer}</footer>

      {uiHidden ? (
        <button type="button" className="ree-show-ui ree-btn ree-btn--sm" onClick={() => useDemo.getState().toggleUi()}>
          {UI.showUi}
        </button>
      ) : null}

      <CassetteDrawer webgl={webgl} />
      <SourcesDrawer />
      <HelpOverlay />
      <ToastHost />
      <Announcer />
    </div>
  );
}

/** Below 768 px the layout switches to the phone arrangement (spec section 12). */
function useNarrow(): boolean {
  const query = '(max-width: 767px)';
  const [narrow, setNarrow] = useState(() => typeof matchMedia === 'function' && matchMedia(query).matches);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(query);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
}

/* ── top bar ──────────────────────────────────────────── */

function TopBar() {
  const feedstockId = useDemo((s) => s.selectedFeedstockId);
  const setFeedstock = useDemo((s) => s.setFeedstock);
  const cassetteId = useDemo((s) => s.loadedCassetteId);
  const openDrawer = useDemo((s) => s.openDrawer);
  const openSources = useDemo((s) => s.openSources);
  const setHelp = useDemo((s) => s.setHelp);
  const theme = useDemo((s) => s.theme);
  const setTheme = useDemo((s) => s.setTheme);
  const run = useDemo((s) => s.run);
  const startRun = useDemo((s) => s.startRun);
  const view = useDemo((s) => s.view);
  const dispatch = useDemo((s) => s.dispatch);
  const tier = useDemo((s) => s.tier);

  return (
    <header className="ree-topbar">
      <Link to={BACK_PATH} className="ree-icon-btn" aria-label={UI.back} title={UI.back}>
        <Glyph name="back" />
      </Link>
      <div className="ree-title">
        <strong>{UI.title}</strong>
        <span>{UI.subtitle}</span>
      </div>
      <label className="ree-field ree-field--inline">
        <span className="ree-field-label">{UI.feedstock}</span>
        <select value={feedstockId} onChange={(e) => setFeedstock(e.target.value)}>
          {FEEDSTOCKS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="ree-chip" onClick={() => openDrawer()} aria-label={`${UI.cassette}: ${cassetteId}`}>
        <Glyph name="cassette" />
        <span className="ree-mono">{cassetteId}</span>
      </button>
      <div className="ree-topbar-spacer" />
      {run ? null : (
        <button type="button" className="ree-btn ree-btn--primary ree-btn--sm" onClick={startRun}>
          {UI.transport.start}
        </button>
      )}
      {tier !== 'static' ? (
        <div className="ree-segmented ree-segmented--sm" role="group" aria-label={UI.views.exploded}>
          <button type="button" aria-pressed={view.kind !== 'exploded'} onClick={() => view.kind === 'exploded' && dispatch({ type: 'TOGGLE_EXPLODED' })}>
            {UI.assemble}
          </button>
          <button type="button" aria-pressed={view.kind === 'exploded'} onClick={() => view.kind !== 'exploded' && dispatch({ type: 'TOGGLE_EXPLODED' })}>
            {UI.explode}
          </button>
        </div>
      ) : null}
      <button type="button" className="ree-btn ree-btn--sm" onClick={() => openSources(null)}>
        <Glyph name="sources" />
        {UI.sources}
      </button>
      <button
        type="button"
        className="ree-icon-btn"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        aria-label={`${UI.theme.label}: ${theme === 'dark' ? UI.theme.light : UI.theme.dark}`}
      >
        <Glyph name={theme === 'dark' ? 'sun' : 'moon'} />
      </button>
      <button type="button" className="ree-icon-btn" onClick={() => setHelp(true)} aria-label={UI.helpButton}>
        <Glyph name="help" />
      </button>
    </header>
  );
}

/* ── left rail ────────────────────────────────────────── */

function Rail() {
  const view = useDemo((s) => s.view);
  const dispatch = useDemo((s) => s.dispatch);
  const runningModule = useDemo((s) => {
    const snap = getSnapshot(s);
    return snap && !snap.finished ? snap.moduleId : null;
  });
  const focused = focusedModuleId(view);
  const swapping = view.kind === 'swap' ? view.moduleId : null;

  return (
    <nav className="ree-rail" aria-label={UI.rail}>
      {BAY_MODULES.map((m, i) => {
        const state = swapping === m.id ? 'attention' : runningModule === m.id ? 'running' : 'idle';
        return (
          <button
            key={m.id}
            type="button"
            className="ree-rail-btn"
            aria-pressed={focused === m.id}
            aria-label={`${m.id} ${m.name}`}
            title={`${i + 1}${UI.optionSep}${m.name}`}
            onClick={() => dispatch({ type: 'FOCUS', moduleId: m.id })}
          >
            <LampShape state={state} />
            <span className="ree-mono">{m.id.slice(1)}</span>
          </button>
        );
      })}
      <span className="ree-rail-sep" aria-hidden="true" />
      <button
        type="button"
        className="ree-rail-btn"
        aria-pressed={focused === 'M10'}
        aria-label={`M10 ${getModule('M10').name}`}
        title={getModule('M10').name}
        onClick={() => dispatch({ type: 'FOCUS', moduleId: 'M10' })}
      >
        <LampShape state={runningModule === 'M10' ? 'running' : 'idle'} />
        <span className="ree-mono">10</span>
      </button>
    </nav>
  );
}

/** While a swap runs, a cancel control that reverses the timeline. */
function SwapBar() {
  const view = useDemo((s) => s.view);
  const dispatch = useDemo((s) => s.dispatch);
  if (view.kind !== 'swap') return null;
  return (
    <div className="ree-swapbar" role="status">
      <span>
        {UI.views.swap} <span className="ree-mono">{view.moduleId}</span>
      </span>
      {view.direction === 'forward' ? (
        <button type="button" className="ree-btn ree-btn--sm" onClick={() => dispatch({ type: 'SWAP_CANCEL' })}>
          {UI.cancelSwap}
        </button>
      ) : null}
    </div>
  );
}

/* ── accessibility surfaces ───────────────────────────── */

/** The canvas's accessible name: view, focused module and run stage, kept current. */
function CanvasLabel() {
  const label = useDemo((s) => {
    const id = focusedModuleId(s.view);
    const snap = getSnapshot(s);
    return UI.canvasLabel(
      UI.views[s.view.kind],
      id ? `${id} ${getModule(id).name}` : null,
      snap && !snap.finished ? STAGES[snap.stageIndex].label : null,
    );
  });
  // The label sits on the stage wrapper's first child so the canvas keeps role="img".
  useEffect(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('.ree-canvas');
    if (!canvas) return;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', label);
  }, [label]);
  return null;
}

/** Polite announcements: stage changes, breakthrough, each cut, and the ledger result. Never particles. */
function Announcer() {
  const [message, setMessage] = useState('');
  useEffect(() => {
    let fired = 0;
    let lastT = -1;
    return useDemo.subscribe((s) => {
      const t = s.run?.clockSeconds ?? null;
      if (t === null) {
        fired = 0;
        lastT = -1;
        return;
      }
      const schedule = getSchedule(s);
      const count = schedule.events.filter((e) => e.at <= t).length;
      // Only announce forward progress; a scrub back resets the cursor quietly.
      if (t < lastT) {
        fired = count;
        lastT = t;
        return;
      }
      lastT = t;
      if (count <= fired) return;
      const fresh = schedule.events.slice(fired, count);
      fired = count;
      const lines = fresh.filter(isAnnounced).map(eventLabel);
      if (fresh.some((e) => e.kind === 'complete')) lines.push(UI.announce.ledger(getLedger(s).balance.closed));
      if (lines.length > 0) setMessage(lines.join('. '));
    });
  }, []);
  return (
    <div className="ree-sr-only" aria-live="polite">
      {message}
    </div>
  );
}
