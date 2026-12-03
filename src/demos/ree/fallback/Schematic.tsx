import { getCassette } from '../content/cassettes';
import { BAY_MODULES } from '../content/modules';
import { UI } from '../content/ui';
import type { LoopId } from '../content/types';
import { flowsAt, LOOP_PATHS, SPECIES_COLOR } from '../sim/flows';
import { focusedModuleId } from '../state/machine';
import { getSnapshot, useDemo } from '../state/store';

/**
 * The no-WebGL fallback (spec section 12): the nine modules as boxes in flow
 * order with the three loops drawn as return paths, full content parity with
 * the 3D view. Clicking a module opens the same panel; the run is advanced by
 * the transport's Next button rather than a clock.
 */

const W = 1000;
const H = 260;
const BOX_W = 88;
const BOX_H = 70;
const GAP = (W - 40 - BOX_W * 9) / 8;
const TOP = 96;
const x0 = (i: number) => 20 + i * (BOX_W + GAP);
const cx = (i: number) => x0(i) + BOX_W / 2;

function loopPath(loop: LoopId): string {
  const { from, to } = LOOP_PATHS[loop];
  const lift = loop === 'mid-fraction' ? 30 : loop === 'reagent-recovery' ? 54 : 78;
  const y = TOP - 8;
  return `M${cx(from)},${y} C${cx(from)},${y - lift} ${cx(to)},${y - lift} ${cx(to)},${y}`;
}

export function Schematic() {
  const s = useDemo((st) => st);
  const snap = getSnapshot(s);
  const focused = focusedModuleId(s.view);
  const dispatch = s.dispatch;
  const preview = s.previewCassetteId ? getCassette(s.previewCassetteId) : undefined;
  const effective = preview ?? getCassette(s.loadedCassetteId);
  const leachBypassed = s.variantByModule.M02 === 'bypass';
  const flows = snap ? flowsAt(snap, leachBypassed) : [];
  const running = snap && !snap.finished ? snap.moduleId : null;

  return (
    <div className="ree-schematic">
      <p className="ree-schematic-note">{UI.noWebgl}</p>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={UI.schematic.title}>
        <line className="ree-sch-manifold" x1={20} y1={TOP + BOX_H + 22} x2={W - 20} y2={TOP + BOX_H + 22} />
        {(Object.keys(LOOP_PATHS) as LoopId[]).map((loop) => (
          <g key={loop} className="ree-sch-loop" data-active={snap?.activeLoops.includes(loop) ? 'true' : undefined}>
            <path d={loopPath(loop)} />
            <text x={(cx(LOOP_PATHS[loop].from) + cx(LOOP_PATHS[loop].to)) / 2} y={TOP - 14 - (loop === 'mid-fraction' ? 22 : loop === 'reagent-recovery' ? 40 : 58)}>
              {UI.loops[loop]}
            </text>
          </g>
        ))}
        {flows
          .filter((f) => f.lane !== 'loop')
          .map((f) => (
            <line
              key={f.key}
              className="ree-sch-flow"
              data-lane={f.lane}
              x1={cx(f.from)}
              x2={cx(f.to)}
              y1={TOP + BOX_H + (f.lane === 'return' ? 36 : 22)}
              y2={TOP + BOX_H + (f.lane === 'return' ? 36 : 22)}
              stroke={SPECIES_COLOR[f.species]}
            />
          ))}
        {BAY_MODULES.map((m, i) => {
          const bypassed = (m.id === 'M06' && effective?.resolution === 'element') || (m.id === 'M02' && leachBypassed);
          return (
            <g
              key={m.id}
              className="ree-sch-module"
              data-focused={focused === m.id ? 'true' : undefined}
              data-running={running === m.id ? 'true' : undefined}
              data-bypassed={bypassed ? 'true' : undefined}
              role="button"
              tabIndex={0}
              aria-label={`${m.id} ${m.name}`}
              onClick={() => dispatch({ type: 'FOCUS', moduleId: m.id })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  dispatch({ type: 'FOCUS', moduleId: m.id });
                }
              }}
            >
              <rect x={x0(i)} y={TOP} width={BOX_W} height={BOX_H} rx={6} />
              <text className="ree-sch-id" x={cx(i)} y={TOP + 24}>
                {m.id}
              </text>
              <foreignObject x={x0(i) + 4} y={TOP + 30} width={BOX_W - 8} height={BOX_H - 32}>
                <div className="ree-sch-name">
                  {bypassed ? (m.id === 'M06' ? UI.panel.bypassed : UI.panel.bypassedVariant) : m.name}
                </div>
              </foreignObject>
              <line className="ree-sch-drop" x1={cx(i)} y1={TOP + BOX_H} x2={cx(i)} y2={TOP + BOX_H + 22} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
