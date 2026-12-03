import { AVAILABLE_CASSETTES, ROADMAP_CASSETTES } from '../content/cassettes';
import { BREAKTHROUGH_AT, STAGES } from '../content/stages';
import { UI } from '../content/ui';
import { specGap } from '../sim/gaps';
import { fmt2, type Ledger } from '../sim/ledger';
import type { Schedule, Snapshot } from '../sim/timeline';
import type { DemoState } from '../state/store';

/**
 * Live readout values. A readout shows a number only when it can be derived
 * from the user's sliders or the scripted timeline; anything the spec does
 * not supply (pH, pressures, conductivity …) renders as a dash and logs a
 * spec gap once, rather than a plausible figure.
 */

const pct = (n: number) => n.toFixed(0);

export function readoutValue(
  moduleId: string,
  readoutId: string,
  s: DemoState,
  snap: Snapshot,
  schedule: Schedule,
  ledger: Ledger,
): string | null {
  const committed = s.cassetteCycles[s.loadedCassetteId] ?? 0;
  const purity = Number(s.controlValues['M06.purity-target']).toFixed(1);
  const key = `${moduleId}.${readoutId}`;

  switch (key) {
    case 'M01.sample-index':
      return String(committed + 1);
    case 'M02.leach-recovery':
      if (s.variantByModule.M02 === 'bypass') return null;
      return pct(Number(s.controlValues['ledger.leach']) * snap.leach);
    case 'M03.guard-saturation':
      return pct(snap.guard * Number(s.controlValues['M03.guard-loading']));
    case 'M04.bed-saturation':
      return pct(snap.bedLoad * 100);
    case 'M04.cassette-cycles':
    case 'M08.cycles-completed':
      return String(committed + snap.counterIncremented);
    case 'M04.breakthrough-countdown': {
      const load = schedule.segments.find((x) => x.stageId === 'load' && x.pass === snap.pass) ?? schedule.segments.find((x) => x.stageId === 'load');
      if (!load) return null;
      const scale = load.duration / STAGES.find((x) => x.id === 'load')!.durationSeconds;
      const remaining = load.start + BREAKTHROUGH_AT * scale - snap.t;
      return Math.max(0, remaining).toFixed(1);
    }
    case 'M05.impurity-rejected':
      return pct(snap.wash * 100);
    case 'M06.gradient-strength':
      return snap.stageId === 'elute' ? UI.stepOf(Math.min(snap.cutsDone + 1, snap.cutsTotal), snap.cutsTotal) : null;
    case 'M06.cut-index':
      return UI.cutOf(snap.cutsDone, snap.cutsTotal);
    case 'M06.fraction-purity':
    case 'M07.assay-purity':
      return purity;
    case 'M07.product-mass':
      return fmt2(ledger.balance.product * snap.oxide);
    case 'M09.residual-re':
      return snap.raffinate > 0 || snap.finished ? fmt2(ledger.balance.raffinate) : fmt2(0);
    case 'M10.active-stage':
      return snap.finished ? UI.events.complete : STAGES[snap.stageIndex].label;
    case 'M10.balance-status':
      return ledger.balance.closed ? UI.balanceClosedShort : UI.balanceOpenShort;
    case 'M10.registry-summary':
      return UI.registry(AVAILABLE_CASSETTES.length, ROADMAP_CASSETTES.length);
    default:
      return specGap(`readout.${key}`);
  }
}
