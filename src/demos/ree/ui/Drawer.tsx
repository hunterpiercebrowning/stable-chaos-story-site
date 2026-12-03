import { useEffect, useRef, useState, type DragEvent } from 'react';
import {
  AVAILABLE_CASSETTES,
  CATALOGUE_STEPS,
  getCassette,
  ROADMAP_CASSETTES,
  ROADMAP_COPY,
  ROADMAP_COPY_FACTS,
} from '../content/cassettes';
import { getModule } from '../content/modules';
import type { CassetteManifest, FactId } from '../content/types';
import { specGap } from '../sim/gaps';
import { UI } from '../content/ui';
import { useDemo } from '../state/store';
import { Glyph } from './icons';
import { Rich } from './Rich';

/**
 * The cassette drawer (spec section 9): the feature that makes this an
 * assembly line. Two shelves that never share a treatment: available
 * cassettes, modelled on published binders, and roadmap slots rendered
 * ghosted with no binder identified. The roadmap shelf is always shown.
 */

export const CASSETTE_MIME = 'application/x-ree-cassette';
/** Fired on window when a roadmap cassette is dropped on the bay, so its card can shake. */
export const REJECT_EVENT = 'ree-cassette-rejected';

export function CassetteDrawer({ webgl }: { webgl: boolean }) {
  const { open, selectedId } = useDemo((s) => s.cassetteDrawer);
  const close = useDemo((s) => s.closeDrawer);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  if (!open) return null;
  const selected = getCassette(selectedId) ?? AVAILABLE_CASSETTES[0];

  return (
    <div className="ree-drawer ree-cassettes" role="dialog" aria-label={UI.drawer} tabIndex={-1} ref={ref}>
      <header className="ree-drawer-head">
        <h2>{UI.drawer}</h2>
        <button type="button" className="ree-icon-btn" onClick={close} aria-label={UI.drawerUi.close}>
          <Glyph name="close" />
        </button>
      </header>
      <p className="ree-note">{UI.drawerUi.dragHint}</p>

      <Shelf kind="available" items={AVAILABLE_CASSETTES} selectedId={selected.id} />
      <Shelf kind="roadmap" items={ROADMAP_CASSETTES} selectedId={selected.id} />

      <div className="ree-manifest-wrap">
        {webgl ? <CassetteSpinner manifest={selected} /> : null}
        {selected.status === 'available' ? <Manifest c={selected} /> : <RoadmapDetail c={selected} />}
      </div>

      <footer className="ree-steps">
        <span className="ree-field-label">{UI.drawerUi.stepsTitle}</span>
        <ol>
          {CATALOGUE_STEPS.map((step, i) => (
            <li key={i}>
              <span className="ree-mono">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </footer>
    </div>
  );
}

function Shelf({ kind, items, selectedId }: { kind: 'available' | 'roadmap'; items: readonly CassetteManifest[]; selectedId: string }) {
  return (
    <section className="ree-shelf" data-kind={kind} aria-label={kind === 'available' ? UI.drawerUi.available : UI.drawerUi.roadmap}>
      <div className="ree-shelf-head">
        <span className="ree-hud-title">{kind === 'available' ? UI.drawerUi.available : UI.drawerUi.roadmap}</span>
        <span className="ree-note">{kind === 'available' ? UI.drawerUi.availableNote : UI.drawerUi.roadmapNote}</span>
      </div>
      <div className="ree-shelf-grid">
        {items.map((c) => (
          <CassetteCard key={c.id} c={c} selected={c.id === selectedId} />
        ))}
      </div>
    </section>
  );
}

function CassetteCard({ c, selected }: { c: CassetteManifest; selected: boolean }) {
  const select = useDemo((s) => s.selectDrawerCassette);
  const loadedId = useDemo((s) => s.loadedCassetteId);
  const [shake, setShake] = useState(0);
  const roadmap = c.status !== 'available';

  useEffect(() => {
    const onReject = (e: Event) => {
      if ((e as CustomEvent<string>).detail === c.id) setShake((n) => n + 1);
    };
    window.addEventListener(REJECT_EVENT, onReject);
    return () => window.removeEventListener(REJECT_EVENT, onReject);
  }, [c.id]);

  const onDragStart = (e: DragEvent) => {
    e.dataTransfer.setData(CASSETTE_MIME, c.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <button
      type="button"
      key={shake}
      className="ree-cassette-card"
      data-roadmap={roadmap ? 'true' : undefined}
      data-shake={shake > 0 ? 'true' : undefined}
      aria-pressed={selected}
      draggable
      onDragStart={onDragStart}
      onClick={() => select(c.id)}
    >
      <span className="ree-cassette-glyph" aria-hidden="true">
        <span className="ree-cassette-bed" />
      </span>
      <span className="ree-mono ree-cassette-id">{c.id}</span>
      <span className="ree-cassette-binder">{roadmap ? c.targets[0] : c.binder}</span>
      <span className="ree-cassette-status">
        {roadmap ? UI.drawerUi.statusRoadmap : c.id === loadedId ? UI.drawerUi.loaded : c.supports}
      </span>
    </button>
  );
}

function Manifest({ c }: { c: CassetteManifest }) {
  const loadedId = useDemo((s) => s.loadedCassetteId);
  const requestCassette = useDemo((s) => s.requestCassette);
  const openSources = useDemo((s) => s.openSources);
  const onFact = (id: FactId) => openSources(c.factIds, id);
  const f = UI.drawerUi.fields;
  const formatLabel = getModule('M04').variants.find((v) => v.id === c.format)?.label ?? c.format;
  const rows: [string, string][] = [
    [f.resolution, c.resolution],
    [f.targets, c.targets.join(', ')],
    [f.passthrough, c.passthrough.join(', ')],
    [f.supports, c.supports],
    [f.cutPlan, c.cutPlan.map((x) => x.reagentStep).join(UI.optionSep)],
    [f.phWindow, `${c.phWindow[0] ?? UI.gap} to ${c.phWindow[1] ?? UI.gap}`],
    [f.format, formatLabel],
  ];
  if (c.phWindow[0] === null || c.phWindow[1] === null) specGap(`cassette.phWindow ${c.id}`);
  return (
    <div className="ree-manifest">
      <div className="ree-manifest-title">
        <span className="ree-mono">{c.id}</span>
        <strong>{c.binder}</strong>
      </div>
      <p className="ree-manifest-note">
        <Rich text={c.note} seen={new Set()} onFact={onFact} />
      </p>
      <span className="ree-field-label">{UI.drawerUi.manifest}</span>
      <dl className="ree-manifest-grid">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        className="ree-btn ree-btn--primary"
        disabled={c.id === loadedId}
        onClick={() => requestCassette(c.id)}
      >
        {c.id === loadedId ? UI.drawerUi.loaded : UI.drawerUi.load}
      </button>
    </div>
  );
}

function RoadmapDetail({ c }: { c: CassetteManifest }) {
  const previewId = useDemo((s) => s.previewCassetteId);
  const togglePreview = useDemo((s) => s.togglePreview);
  const openSources = useDemo((s) => s.openSources);
  const onFact = (id: FactId) => openSources([...ROADMAP_COPY_FACTS], id);
  const on = previewId === c.id;
  return (
    <div className="ree-manifest ree-manifest--roadmap">
      <div className="ree-manifest-title">
        <span className="ree-mono">{c.id}</span>
        <strong>{c.targets[0]}</strong>
        <span className="ree-badge" data-strength="roadmap">
          {UI.drawerUi.statusRoadmap}
        </span>
      </div>
      <p>
        <Rich text={ROADMAP_COPY} seen={new Set()} onFact={onFact} />
      </p>
      <label className="ree-toggle">
        <input type="checkbox" checked={on} onChange={() => togglePreview(c.id)} />
        <span>{UI.drawerUi.previewToggle}</span>
      </label>
      <ul className="ree-preview-list" data-on={on ? 'true' : undefined}>
        {UI.drawerUi.previewChanges.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}

/** One small WebGL view of the selected cassette, spun by drag. */
function CassetteSpinner({ manifest }: { manifest: CassetteManifest }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<{ show(m: CassetteManifest): void; setTheme(t: 'dark' | 'light'): void; dispose(): void } | null>(null);
  const [failed, setFailed] = useState(false);
  const theme = useDemo((s) => s.theme);

  useEffect(() => {
    let disposed = false;
    import('../scene/cassetteViewer')
      .then(({ createCassetteViewer }) => {
        if (disposed || !canvasRef.current) return;
        try {
          const viewer = createCassetteViewer(canvasRef.current);
          viewerRef.current = viewer;
          viewer.setTheme(useDemo.getState().theme);
          viewer.show(getCassette(useDemo.getState().cassetteDrawer.selectedId) ?? AVAILABLE_CASSETTES[0]);
        } catch {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      viewerRef.current?.dispose();
      viewerRef.current = null;
    };
  }, []);

  useEffect(() => {
    viewerRef.current?.show(manifest);
  }, [manifest]);

  useEffect(() => {
    viewerRef.current?.setTheme(theme);
  }, [theme]);

  if (failed) return null;
  return (
    <figure className="ree-spinner">
      <canvas ref={canvasRef} aria-hidden="true" />
      <figcaption className="ree-note">{UI.drawerUi.spinHint}</figcaption>
    </figure>
  );
}
