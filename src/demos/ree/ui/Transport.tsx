import { STAGES } from '../content/stages';
import { UI } from '../content/ui';
import { fmtSeconds } from '../sim/events';
import { getSchedule, SPEEDS, useDemo } from '../state/store';
import { Glyph } from './icons';

/**
 * Run transport: play or pause, step one stage, reset, speed, and a scrub
 * bar with a tick at every stage boundary. Speed changes never touch the
 * clock. In the schematic fallback the same bar carries a Next button
 * instead of a clock (`stepper`).
 */
export function Transport({ stepper = false }: { stepper?: boolean }) {
  const run = useDemo((s) => s.run);
  const schedule = useDemo(getSchedule);
  const togglePlay = useDemo((s) => s.togglePlay);
  const stepStage = useDemo((s) => s.stepStage);
  const resetRun = useDemo((s) => s.resetRun);
  const setSpeed = useDemo((s) => s.setSpeed);
  const scrubTo = useDemo((s) => s.scrubTo);
  const t = run?.clockSeconds ?? 0;
  const stageAt = [...schedule.segments].reverse().find((seg) => t >= seg.start) ?? schedule.segments[0];

  return (
    <div className="ree-transport" role="group" aria-label={UI.transport.scrub}>
      {stepper ? (
        <button type="button" className="ree-btn ree-btn--primary" onClick={stepStage}>
          {run ? UI.transport.next : UI.transport.start}
        </button>
      ) : (
        <>
          <button
            type="button"
            className="ree-icon-btn ree-icon-btn--primary"
            onClick={togglePlay}
            aria-label={run?.playing ? UI.transport.pause : UI.transport.play}
          >
            <Glyph name={run?.playing ? 'pause' : 'play'} />
          </button>
          <button type="button" className="ree-icon-btn" onClick={stepStage} aria-label={UI.transport.step}>
            <Glyph name="step" />
          </button>
        </>
      )}
      <button type="button" className="ree-icon-btn" onClick={resetRun} aria-label={UI.transport.reset} disabled={!run}>
        <Glyph name="reset" />
      </button>

      <div className="ree-scrub">
        <div className="ree-scrub-ticks" aria-hidden="true">
          {schedule.segments.map((seg) => (
            <span
              key={seg.index}
              className="ree-scrub-tick"
              data-pass={seg.pass}
              style={{ left: `${(seg.start / schedule.total) * 100}%` }}
              title={STAGES[seg.stageIndex].label}
            />
          ))}
        </div>
        <input
          type="range"
          aria-label={UI.transport.scrub}
          min={0}
          max={schedule.total}
          step={0.05}
          value={t}
          disabled={stepper}
          onChange={(e) => scrubTo(Number(e.target.value))}
        />
        <div className="ree-scrub-meta">
          <span className="ree-mono">
            {fmtSeconds(t)} / {fmtSeconds(schedule.total)}
          </span>
          <span>{run ? `${STAGES[stageAt.stageIndex].moduleId}${UI.optionSep}${stageAt.label}` : UI.hud.idle}</span>
        </div>
      </div>

      {stepper ? null : (
        <div className="ree-speed" role="group" aria-label={UI.transport.speed}>
          {SPEEDS.map((sp) => (
            <button
              key={sp}
              type="button"
              className="ree-mono"
              aria-pressed={(run?.speed ?? 1) === sp}
              disabled={!run}
              onClick={() => setSpeed(sp)}
            >
              {UI.speedLabel(sp)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
