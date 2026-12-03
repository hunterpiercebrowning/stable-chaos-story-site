import { useState } from 'react';
import { getCassette } from '../content/cassettes';
import type { FactId } from '../content/types';
import { UI } from '../content/ui';
import { eventLog, fmtSeconds } from '../sim/events';
import { fmt2, LEDGER_LIMITS } from '../sim/ledger';
import { getAdvisory, getLedger, getSchedule, getSnapshot, useDemo } from '../state/store';
import { FactMarker } from './Rich';

/**
 * The HUD: the two-column ledger with its mass balance, the loops, the
 * contract advisory, the second-pass decision and the event log. Modelled
 * values come from the user's sliders; the reference column only ever shows
 * a published figure with its fact ID, or a dash.
 */
export function Hud({ compact = false }: { compact?: boolean }) {
  const [logOpen, setLogOpen] = useState(true);
  const [ledgerOpen, setLedgerOpen] = useState<boolean | null>(null);
  // In module focus the ledger folds to its balance line so the module stays in view; the reader can reopen it.
  const showLedger = ledgerOpen ?? !compact;
  return (
    <div className="ree-hud">
      {showLedger ? <Ledger onFold={() => setLedgerOpen(false)} /> : <LedgerSummary onOpen={() => setLedgerOpen(true)} />}
      <RunNotices />
      <section className="ree-hud-block">
        <button type="button" className="ree-hud-toggle" aria-expanded={logOpen} onClick={() => setLogOpen(!logOpen)}>
          {UI.hud.eventLog}
        </button>
        {logOpen && !compact ? <EventLog /> : null}
      </section>
    </div>
  );
}

const SLIDER_KEYS: Record<string, { key: string; limits: { min: number; max: number; step: number } }> = {
  leach: { key: 'ledger.leach', limits: LEDGER_LIMITS.leachRecovery },
  capture: { key: 'ledger.capture', limits: LEDGER_LIMITS.captureEfficiency },
  desorption: { key: 'ledger.desorption', limits: LEDGER_LIMITS.desorptionEfficiency },
  resolution: { key: 'M06.cuts', limits: LEDGER_LIMITS.cuts },
};

function LedgerSummary({ onOpen }: { onOpen: () => void }) {
  const { balance } = useDemo(getLedger);
  return (
    <section className="ree-hud-block ree-balance" data-closed={balance.closed ? 'true' : 'false'}>
      <button type="button" className="ree-hud-toggle" aria-expanded={false} onClick={onOpen}>
        {UI.hud.ledger}
      </button>
      <p className="ree-balance-status">
        <span className="ree-balance-mark" aria-hidden="true">
          {balance.closed ? '\u2713' : '\u2715'}
        </span>
        {balance.closed ? UI.hud.closed : UI.hud.open}
      </p>
    </section>
  );
}

function Ledger({ onFold }: { onFold: () => void }) {
  const ledger = useDemo(getLedger);
  const setControl = useDemo((s) => s.setControl);
  const openSources = useDemo((s) => s.openSources);
  const bypass = useDemo((s) => s.variantByModule.M02 === 'bypass');
  const facts = ledger.lines.flatMap((l) => (l.referenceFactId ? [l.referenceFactId] : []));
  const onFact = (id: FactId) => openSources(facts, id);
  const { balance } = ledger;

  return (
    <section className="ree-hud-block ree-ledger" aria-label={UI.hud.ledger}>
      <div className="ree-ledger-head">
        <button type="button" className="ree-hud-toggle" aria-expanded={true} onClick={onFold}>
          {UI.hud.ledger}
        </button>
        <span className="ree-ledger-col">
          {UI.hud.modelled}
          <span className="ree-note">{UI.hud.modelledNote}</span>
        </span>
        <span className="ree-ledger-col">{UI.hud.reference}</span>
      </div>
      {ledger.lines.map((line) => {
        const slider = SLIDER_KEYS[line.id];
        const disabled = line.id === 'leach' && bypass;
        return (
          <div key={line.id} className="ree-ledger-row">
            <span className="ree-ledger-label">{line.label}</span>
            <span className="ree-ledger-modelled">
              <span className="ree-mono">
                {line.unit === 'cuts' ? line.modelled : line.modelled.toFixed(1)}
                <span className="ree-unit"> {line.unit === 'cuts' ? UI.hud.cuts : line.unit}</span>
              </span>
              {slider ? (
                <input
                  type="range"
                  aria-label={line.label}
                  min={slider.limits.min}
                  max={slider.limits.max}
                  step={slider.limits.step}
                  value={line.modelled}
                  disabled={disabled}
                  onChange={(e) => setControl(slider.key, Number(e.target.value))}
                />
              ) : null}
            </span>
            <span className="ree-ledger-ref">
              {line.referenceText ?? UI.gap}
              {line.referenceFactId ? (
                <sup className="ree-fn-group">
                  <FactMarker id={line.referenceFactId} onOpen={onFact} />
                </sup>
              ) : null}
            </span>
          </div>
        );
      })}

      <div className="ree-balance" data-closed={balance.closed ? 'true' : 'false'}>
        <span className="ree-hud-title">{UI.hud.balance}</span>
        <dl className="ree-balance-grid">
          {(
            [
              [UI.hud.balanceIn, balance.in],
              [UI.hud.product, balance.product],
              [UI.hud.raffinate, balance.raffinate],
              [UI.hud.residue, balance.residue],
            ] as const
          ).map(([label, v]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd className="ree-mono">{fmt2(v)}</dd>
            </div>
          ))}
        </dl>
        <p className="ree-balance-status">
          <span className="ree-balance-mark" aria-hidden="true">
            {balance.closed ? '✓' : '✕'}
          </span>
          {balance.closed ? UI.hud.closed : UI.hud.open}
          {balance.closed ? null : (
            <span className="ree-mono">
              {' '}
              {UI.hud.discrepancy} {fmt2(balance.discrepancy)}
            </span>
          )}
          <span className="ree-note"> {UI.hud.units}</span>
        </p>
      </div>
    </section>
  );
}

function RunNotices() {
  const snap = useDemo(getSnapshot);
  const secondPass = useDemo((s) => s.run?.secondPass ?? null);
  const decide = useDemo((s) => s.decideSecondPass);
  const advisory = useDemo(getAdvisory);
  const requestCassette = useDemo((s) => s.requestCassette);
  const previewId = useDemo((s) => s.previewCassetteId);
  const togglePreview = useDemo((s) => s.togglePreview);
  const cycle = useDemo((s) => getSchedule(s).cycleSeconds);
  const preview = previewId ? getCassette(previewId) : undefined;

  return (
    <>
      {preview ? (
        <section className="ree-hud-block ree-notice" data-tone="accent">
          <p>
            <strong>{UI.hud.previewOn}</strong> <span className="ree-mono">{preview.id}</span>
          </p>
          <p>
            {UI.hud.cycle} <span className="ree-mono">{`${cycle} ${UI.units.seconds}`}</span>. {UI.hud.elementSaving}.
          </p>
          <button type="button" className="ree-btn ree-btn--sm" onClick={() => togglePreview(preview.id)}>
            {UI.hud.previewOff}
          </button>
        </section>
      ) : null}

      {advisory ? (
        <section className="ree-hud-block ree-notice" data-tone="caution">
          <p>
            <strong>{UI.hud.advisory}</strong>
          </p>
          <button type="button" className="ree-btn ree-btn--sm" onClick={() => requestCassette(advisory.cassetteId)}>
            {advisory.cassetteId}
          </button>
        </section>
      ) : null}

      {snap && snap.activeLoops.length > 0 ? (
        <section className="ree-hud-block ree-loops">
          {snap.activeLoops.map((l) => (
            <span key={l} className="ree-loop-chip" data-loop={l}>
              {UI.loops[l]}
            </span>
          ))}
        </section>
      ) : null}

      {snap && snap.decisionOpen ? (
        <section className="ree-hud-block ree-notice" data-tone="accent" role="group" aria-label={UI.hud.secondPassPrompt}>
          <p>{UI.hud.secondPassPrompt}</p>
          <div className="ree-row">
            <button type="button" className="ree-btn ree-btn--sm ree-btn--primary" onClick={() => decide(true)}>
              {UI.hud.secondPassAccept}
            </button>
            <button type="button" className="ree-btn ree-btn--sm" onClick={() => decide(false)}>
              {UI.hud.secondPassDecline}
            </button>
          </div>
        </section>
      ) : null}
      {snap && secondPass === 'accepted' && snap.pass === 2 ? (
        <section className="ree-hud-block ree-notice">
          <p>{UI.hud.secondPassAccepted}</p>
        </section>
      ) : null}
    </>
  );
}

function EventLog() {
  const t = useDemo((s) => s.run?.clockSeconds ?? null);
  const schedule = useDemo(getSchedule);
  const scrubTo = useDemo((s) => s.scrubTo);
  if (t === null) return <p className="ree-note">{UI.hud.idle}</p>;
  const entries = eventLog(schedule, t);
  return (
    <ol className="ree-log">
      {entries
        .slice()
        .reverse()
        .map((e) => (
          <li key={e.index}>
            <button type="button" onClick={() => scrubTo(e.at)}>
              <span className="ree-mono">{fmtSeconds(e.at)}</span>
              <span>{e.label}</span>
            </button>
          </li>
        ))}
    </ol>
  );
}
