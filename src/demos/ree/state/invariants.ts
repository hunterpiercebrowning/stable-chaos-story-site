import { CASSETTES } from '../content/cassettes';
import { hasFact } from '../content/facts';
import { MODULES } from '../content/modules';
import { ELEMENT_ELUTE_SECONDS } from '../content/stages';
import type { CassetteManifest, ModuleSpec } from '../content/types';
import { buildSchedule, cutTimes, type RunConfig } from '../sim/timeline';

/**
 * Runtime assertions for the spec's invariants (section 10). They throw in
 * development and in tests, and log in production. The honesty gate is also
 * enforced by the type checker (see `AdvantageCard`); this is the loud
 * runtime copy, naming the module.
 */

const DEV = import.meta.env.DEV || import.meta.env.MODE === 'test';

export function reportInvariant(message: string): void {
  const text = `[ree-demo invariant] ${message}`;
  if (DEV) throw new Error(text);
  console.error(text);
}

/** 1 and 2: every demonstrated card cites a fact that resolves; exactly one trade-off. */
export function assertModule(m: ModuleSpec): void {
  for (const card of m.cards) {
    if (card.strength === 'demonstrated' && (!card.factId || !hasFact(card.factId))) {
      reportInvariant(`${m.id}: a demonstrated card has no resolvable fact ID ("${card.claim.slice(0, 48)}")`);
    }
    // The spec asks for claims under 140 characters but also for its copy verbatim; one of its own
    // cards runs longer, so the length is a warning, not an invariant.
    if (card.claim.length >= 140) console.warn(`[ree-demo] ${m.id}: card claim is ${card.claim.length} chars (spec asks for < 140)`);
  }
  if (!m.tradeOff || typeof m.tradeOff.statement !== 'string' || m.tradeOff.statement.length === 0) {
    reportInvariant(`${m.id}: exactly one trade-off is required`);
  }
  for (const id of m.tradeOff.factIds) if (!hasFact(id)) reportInvariant(`${m.id}: trade-off cites unknown fact ${id}`);
  if (m.cards.length < 1 || m.cards.length > 4) reportInvariant(`${m.id}: needs one to four advantage cards`);
}

/** 3: a roadmap cassette has an empty cut plan. */
export function assertCassette(c: CassetteManifest): void {
  if (c.status === 'no-binder-identified' && c.cutPlan.length > 0) {
    reportInvariant(`${c.id}: a roadmap cassette must have an empty cut plan`);
  }
  for (const id of c.factIds) if (!hasFact(id)) reportInvariant(`${c.id}: cites unknown fact ${id}`);
}

/** 3: a roadmap cassette can never be assigned to the bay. */
export function assertLoadable(c: CassetteManifest): void {
  if (c.status !== 'available') reportInvariant(`${c.id}: no binder identified, cannot be loaded`);
}

/** 4: an element-resolution cassette runs a 4 s elute with a one-cut plan. */
export function assertElementRun(config: RunConfig): void {
  if (config.resolution !== 'element') return;
  const schedule = buildSchedule(config);
  const elute = schedule.segments.find((s) => s.stageId === 'elute' && s.pass === 1);
  if (!elute || elute.duration !== ELEMENT_ELUTE_SECONDS) reportInvariant('element run: elute stage must be 4 s');
  if (cutTimes(config).length !== 1) reportInvariant('element run: cut plan must have length 1');
}

/** Checks the whole content pack once, at load. */
export function assertContent(): void {
  for (const m of MODULES) assertModule(m);
  for (const c of CASSETTES) assertCassette(c);
  assertElementRun({
    leachBypassed: false,
    resolution: 'element',
    cuts: 4,
    purityTarget: 99,
    leadLag: true,
    reagentRecovery: true,
    secondPass: 'pending',
  });
}
