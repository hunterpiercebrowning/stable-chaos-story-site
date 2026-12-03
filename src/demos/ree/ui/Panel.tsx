import { useMemo } from 'react';
import { AVAILABLE_CASSETTES, getCassette } from '../content/cassettes';
import { FEEDSTOCKS } from '../content/feedstocks';
import { getModule } from '../content/modules';
import type { FactId, ModuleControl, ModuleSpec } from '../content/types';
import { UI } from '../content/ui';
import { getLedger, getSchedule, getSnapshot, useDemo, type DemoState } from '../state/store';
import { Card, ComparisonStrip } from './Cards';
import { FadeCurve, GradientChart, RecipeGraph } from './charts';
import { Glyph } from './icons';
import { readoutValue } from './readouts';
import { Rich } from './Rich';

/**
 * The advantage panel (spec section 6): the same seven sections for every
 * module, so a reader learns it once. Header, what it does, what it
 * replaces, advantage cards (with the comparison strip), the trade-off
 * (never collapsible), the module's own controls, and live readouts.
 */
export function Panel({ moduleId, onClose }: { moduleId: string; onClose: () => void }) {
  const module = getModule(moduleId);
  const openSources = useDemo((s) => s.openSources);

  // Every fact this panel cites, for the drawer a footnote opens.
  const panelFacts = useMemo(() => {
    const ids = new Set<FactId>();
    for (const c of module.cards) if (c.factId) ids.add(c.factId);
    for (const id of module.tradeOff.factIds) ids.add(id);
    return [...ids];
  }, [module]);
  const onFact = (id: FactId) => openSources(panelFacts, id);

  // One glossary pass per panel render: the first use of each term is marked.
  const seen = new Set<string>();

  return (
    <aside className="ree-panel" aria-label={`${module.id} ${module.name}`}>
      <div className="ree-panel-grip" aria-hidden="true" />
      <header className="ree-panel-head">
        <div className="ree-panel-title">
          <span className="ree-mono ree-panel-id">{module.id}</span>
          <h2>{module.name}</h2>
          <button type="button" className="ree-icon-btn" onClick={onClose} aria-label={UI.panel.close}>
            <Glyph name="close" />
          </button>
        </div>
        {module.variants.length > 0 ? <VariantSelect module={module} /> : null}
      </header>

      <div className="ree-panel-body">
        <section className="ree-section">
          <h3>{UI.panel.does}</h3>
          <p>
            <Rich text={module.does} seen={seen} onFact={onFact} />
          </p>
        </section>

        <section className="ree-section">
          <h3>{UI.panel.replaces}</h3>
          <p>{module.replaces ? <Rich text={module.replaces} seen={seen} onFact={onFact} /> : UI.panel.noIncumbent}</p>
        </section>

        <section className="ree-section">
          <h3>{UI.panel.advantages}</h3>
          <ul className="ree-cards">
            {module.cards.map((card, i) => (
              <Card key={i} card={card} seen={seen} onFact={onFact} />
            ))}
          </ul>
          <ComparisonStrip module={module} />
        </section>

        <section className="ree-section ree-tradeoff">
          <h3>{UI.panel.tradeOff}</h3>
          <p>
            <Rich text={module.tradeOff.statement} seen={seen} onFact={onFact} />
          </p>
        </section>

        <section className="ree-section">
          <h3>{UI.panel.controls}</h3>
          <ModuleControls module={module} />
        </section>

        <section className="ree-section">
          <h3>{UI.panel.readouts}</h3>
          <Readouts module={module} />
        </section>

        {module.internals.length > 0 ? (
          <section className="ree-section">
            <h3>{UI.panel.internals}</h3>
            <InternalsList module={module} />
          </section>
        ) : null}
      </div>
    </aside>
  );
}

/* ── header variant dropdown (triggers the swap) ─────────── */

function VariantSelect({ module }: { module: ModuleSpec }) {
  const current = useDemo((s) => s.variantByModule[module.id]);
  const swapping = useDemo((s) => s.view.kind === 'swap');
  const requestVariant = useDemo((s) => s.requestVariant);
  const formatsInCatalogue = new Set(AVAILABLE_CASSETTES.map((c) => c.format));
  return (
    <label className="ree-field ree-variant">
      <span className="ree-field-label">{UI.panel.variant}</span>
      <select
        id="ree-variant-select"
        value={current}
        disabled={swapping}
        onChange={(e) => requestVariant(module.id, e.target.value)}
      >
        {module.variants.map((v) => (
          <option key={v.id} value={v.id} disabled={module.id === 'M04' && !formatsInCatalogue.has(v.id as never)}>
            {v.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/* ── controls ────────────────────────────────────────────── */

function ModuleControls({ module }: { module: ModuleSpec }) {
  const openDrawer = useDemo((s) => s.openDrawer);
  return (
    <div className="ree-controls">
      {module.controls.map((c) => (
        <Control key={c.id} module={module} control={c} />
      ))}
      {module.id === 'M04' ? (
        <>
          <button type="button" className="ree-btn" onClick={() => openDrawer()}>
            {UI.panel.openDrawer}
          </button>
          <SizingPanel />
        </>
      ) : null}
      {module.id === 'M06' ? <FractionPlan /> : null}
      {module.id === 'M08' ? <FadeView /> : null}
      {module.id === 'M10' ? <ControlPlaneExtras /> : null}
    </div>
  );
}

function Control({ module, control }: { module: ModuleSpec; control: ModuleControl }) {
  const key = `${module.id}.${control.id}`;
  const value = useDemo((s) => s.controlValues[key]);
  const setControl = useDemo((s) => s.setControl);
  const feedstockId = useDemo((s) => s.selectedFeedstockId);
  const setFeedstock = useDemo((s) => s.setFeedstock);
  const cassetteId = useDemo((s) => s.loadedCassetteId);
  const requestCassette = useDemo((s) => s.requestCassette);
  const swapping = useDemo((s) => s.view.kind === 'swap');

  // Variant selectors in the controls mirror the header dropdown.
  if (control.id === 'variant') {
    return <VariantControl module={module} label={control.label} />;
  }

  if (module.id === 'M01' && control.id === 'feedstock') {
    return (
      <label className="ree-field">
        <span className="ree-field-label">{control.label}</span>
        <select value={feedstockId} onChange={(e) => setFeedstock(e.target.value)}>
          {FEEDSTOCKS.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  if (module.id === 'M04' && control.id === 'cassette') {
    return (
      <label className="ree-field">
        <span className="ree-field-label">{control.label}</span>
        <select value={cassetteId} disabled={swapping} onChange={(e) => requestCassette(e.target.value)}>
          {AVAILABLE_CASSETTES.map((c) => (
            <option key={c.id} value={c.id}>
              {`${c.id}${UI.optionSep}${c.binder}`}
            </option>
          ))}
        </select>
      </label>
    );
  }

  switch (control.kind) {
    case 'select':
      return (
        <label className="ree-field">
          <span className="ree-field-label">{control.label}</span>
          <select value={String(value)} onChange={(e) => setControl(key, e.target.value)}>
            {(control.options ?? []).map((o, i) => (
              <option key={o} value={o}>
                {control.optionLabels?.[i] ?? o}
              </option>
            ))}
          </select>
        </label>
      );
    case 'toggle':
      return (
        <label className="ree-toggle">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => setControl(key, e.target.checked)} />
          <span>{control.label}</span>
        </label>
      );
    case 'editor':
      return (
        <div className="ree-field">
          <span className="ree-field-label">{control.label}</span>
          <div className="ree-stepper" role="group" aria-label={control.label}>
            {Array.from({ length: (control.max ?? 6) - (control.min ?? 1) + 1 }, (_, i) => (control.min ?? 1) + i).map((n) => (
              <button
                key={n}
                type="button"
                className="ree-stepper-btn ree-mono"
                aria-pressed={Number(value) === n}
                onClick={() => setControl(key, n)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      );
    case 'slider': {
      const ends =
        control.id === 'stringency'
          ? UI.panel.stringencyEnds
          : control.id === 'regen-aggressiveness'
            ? UI.panel.aggressivenessEnds
            : null;
      return (
        <label className="ree-field">
          <span className="ree-field-label">
            {control.label}
            {control.unit ? (
              <span className="ree-mono ree-field-value">
                {Number(value)} {control.unit}
              </span>
            ) : null}
          </span>
          <input
            type="range"
            min={control.min}
            max={control.max}
            step={control.step}
            value={Number(value)}
            onChange={(e) => setControl(key, Number(e.target.value))}
          />
          {ends ? (
            <span className="ree-slider-ends">
              <span>{ends[0]}</span>
              <span>{ends[1]}</span>
            </span>
          ) : null}
        </label>
      );
    }
  }
}

function VariantControl({ module, label }: { module: ModuleSpec; label: string }) {
  const current = useDemo((s) => s.variantByModule[module.id]);
  const requestVariant = useDemo((s) => s.requestVariant);
  const swapping = useDemo((s) => s.view.kind === 'swap');
  const formatsInCatalogue = new Set<string>(AVAILABLE_CASSETTES.map((c) => c.format));
  return (
    <div className="ree-field">
      <span className="ree-field-label">{label}</span>
      <div className="ree-segmented" role="group" aria-label={label}>
        {module.variants.map((v) => {
          const unavailable = module.id === 'M04' && !formatsInCatalogue.has(v.id);
          return (
            <button
              key={v.id}
              type="button"
              aria-pressed={current === v.id}
              disabled={swapping || unavailable}
              title={unavailable ? UI.panel.formatUnavailable : undefined}
              onClick={() => requestVariant(module.id, v.id)}
            >
              {v.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── module extras ───────────────────────────────────────── */

/** V_bed = ṁ × t_cycle / q, live from three sliders; labelled approximate, illustrative. */
function SizingPanel() {
  const rate = useDemo((s) => Number(s.controlValues['sizing.rate']));
  const cycle = useDemo((s) => Number(s.controlValues['sizing.cycle']));
  const capacity = useDemo((s) => Number(s.controlValues['sizing.capacity']));
  const setControl = useDemo((s) => s.setControl);
  // g/h × h ÷ (mg/mL) = mL × 1000; shown in litres.
  const litres = (rate * cycle) / capacity;
  const slider = (key: string, label: string, unit: string, min: number, max: number, step: number, v: number) => (
    <label className="ree-field">
      <span className="ree-field-label">
        {label}
        <span className="ree-mono ree-field-value">
          {v} {unit}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={(e) => setControl(key, Number(e.target.value))} />
    </label>
  );
  return (
    <div className="ree-sizing">
      <div className="ree-sizing-head">
        <span>{UI.panel.sizing.title}</span>
        <span className="ree-compare-scale">{UI.panel.sizing.label}</span>
      </div>
      <p className="ree-sizing-formula ree-mono">
        {UI.panel.sizing.formula.v}
        <sub>{UI.panel.sizing.formula.bed}</sub>
        {UI.panel.sizing.formula.mid}
        <sub>{UI.panel.sizing.formula.cycle}</sub>
        {UI.panel.sizing.formula.end}
      </p>
      {slider('sizing.rate', UI.panel.sizing.rate, UI.units.rate, 10, 500, 5, rate)}
      {slider('sizing.cycle', UI.panel.sizing.cycle, UI.units.hours, 1, 12, 0.5, cycle)}
      {slider('sizing.capacity', UI.panel.sizing.capacity, UI.units.capacity, 1, 20, 0.5, capacity)}
      <div className="ree-sizing-result">
        <span>{UI.panel.sizing.result}</span>
        <span className="ree-mono">{`${litres.toFixed(1)} ${UI.units.litres}`}</span>
      </div>
      <p className="ree-note">{UI.panel.sizing.note}</p>
    </div>
  );
}

function FractionPlan() {
  const cuts = useDemo((s) => Number(s.controlValues['M06.cuts']));
  const reagent = useDemo((s) => s.variantByModule.M06);
  const preview = useDemo((s) => s.previewCassetteId);
  const snap = useDemo(getSnapshot);
  const element = preview ? getCassette(preview)?.resolution === 'element' : false;
  const n = element ? 1 : cuts;
  const progress = snap && snap.stageId === 'elute' ? snap.progress : snap && snap.t > 0 && snap.stageIndex > 5 ? 1 : null;
  return (
    <>
      <GradientChart reagent={reagent} cuts={n} progress={progress} />
      <div className="ree-plan">
        <span className="ree-field-label">{UI.panel.fractionPlan}</span>
        <ol>
          {Array.from({ length: n }, (_, i) => (
            <li key={i} data-done={snap && snap.stageId === 'elute' && i < snap.cutsDone ? 'true' : undefined}>
              <span className="ree-mono">{i + 1}</span>
              <span>{UI.reagentStep(reagent, i, n)}</span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

function FadeView() {
  const aggressiveness = useDemo((s) => Number(s.controlValues['M08.regen-aggressiveness']));
  const cycles = useDemo((s) => (s.cassetteCycles[s.loadedCassetteId] ?? 0) + (getSnapshot(s)?.counterIncremented ?? 0));
  return <FadeCurve aggressiveness={aggressiveness} cycles={cycles} />;
}

function ControlPlaneExtras() {
  const openDrawer = useDemo((s) => s.openDrawer);
  const snap = useDemo(getSnapshot);
  const bypass = useDemo((s) => s.variantByModule.M02 === 'bypass');
  return (
    <>
      <RecipeGraph activeIndex={snap && !snap.finished ? snap.stageIndex : null} skipped={bypass ? ['leach'] : []} />
      <button type="button" className="ree-btn" onClick={() => openDrawer()}>
        {UI.panel.openRegistry}
      </button>
    </>
  );
}

/* ── readouts ────────────────────────────────────────────── */

function Readouts({ module }: { module: ModuleSpec }) {
  // Re-render on every clock tick while a run is active.
  const s = useDemo((st) => st);
  const snap = getSnapshot(s);
  const active = snap !== null;
  return (
    <>
      {active ? null : <p className="ree-note">{UI.panel.readoutsIdle}</p>}
      <dl className="ree-readouts" data-idle={active ? undefined : 'true'}>
        {module.readouts.map((r) => {
          const v = active ? readoutValue(module.id, r.id, s, snap, getSchedule(s), getLedger(s)) : null;
          return (
            <div key={r.id} className="ree-readout">
              <dt>{r.label}</dt>
              <dd className="ree-mono">
                {active ? (v ?? UI.gap) : ''}
                {active && v !== null && r.unit ? <span className="ree-unit"> {r.unit}</span> : null}
              </dd>
            </div>
          );
        })}
      </dl>
    </>
  );
}

function InternalsList({ module }: { module: ModuleSpec }) {
  const hovered = useDemo((s: DemoState) => (s.hoveredPart?.moduleId === module.id ? s.hoveredPart.partId : null));
  return (
    <ul className="ree-internals">
      {module.internals.map((p) => (
        <li key={p.id} data-hovered={hovered === p.id ? 'true' : undefined}>
          {p.name}
        </li>
      ))}
    </ul>
  );
}
