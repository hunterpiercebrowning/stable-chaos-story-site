import { STAGES } from '../content/stages';
import { UI } from '../content/ui';
import type { RunEvent, Schedule } from './timeline';

/** The event log's text for one run event. */
export function eventLabel(e: RunEvent): string {
  const stage = e.stageId ? STAGES.find((s) => s.id === e.stageId) : undefined;
  const label = stage?.label ?? '';
  switch (e.kind) {
    case 'stage':
      return e.pass === 2 ? UI.events.secondPassStage(label) : UI.events.stageStart(label);
    case 'skip':
      return UI.events.stageSkipped(label);
    case 'recipe':
      return UI.events.recipe;
    case 'breakthrough':
      return e.leadLag === false ? UI.events.breakthroughNoLag : UI.events.breakthrough;
    case 'cut':
      return UI.events.cut(e.cut ?? 0, e.cuts ?? 0);
    case 'loop':
      return UI.events.loop(e.loop ? UI.loops[e.loop] : '');
    case 'haze':
      return UI.events.haze;
    case 'calcine':
      return UI.events.calcine;
    case 'oxide':
      return UI.events.oxide;
    case 'counter':
      return UI.events.counter;
    case 'decision':
      return UI.events.decision;
    case 'complete':
      return UI.events.complete;
  }
}

/** Events worth announcing to screen readers: stage changes, breakthrough, cuts. */
export function isAnnounced(e: RunEvent): boolean {
  return e.kind === 'stage' || e.kind === 'breakthrough' || e.kind === 'cut' || e.kind === 'skip';
}

/** The log as the HUD shows it: every event up to and including `t`. */
export function eventLog(schedule: Schedule, t: number): { at: number; label: string; index: number }[] {
  const out: { at: number; label: string; index: number }[] = [];
  schedule.events.forEach((e, index) => {
    if (e.at <= t) out.push({ at: e.at, label: eventLabel(e), index });
  });
  return out;
}

/** "12.5 s" in the mono face's tabular digits. */
export const fmtSeconds = (s: number) => `${s.toFixed(1)} s`;
