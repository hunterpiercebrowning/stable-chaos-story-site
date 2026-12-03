import { beforeEach, describe, expect, it } from 'vitest';
import { CASSETTES, getCassette } from './content/cassettes';
import { FACTS } from './content/facts';
import { MODULES } from './content/modules';
import type { ModuleSpec } from './content/types';
import { flowsAt } from './sim/flows';
import { computeLedger } from './sim/ledger';
import { buildSchedule, sample, type RunConfig } from './sim/timeline';
import { assertContent, assertLoadable, assertModule } from './state/invariants';
import { viewReducer, type ViewState } from './state/machine';
import { getSchedule, getSnapshot, useDemo } from './state/store';

const BASE: RunConfig = {
  leachBypassed: false,
  resolution: 'group',
  cuts: 4,
  purityTarget: 99,
  leadLag: true,
  reagentRecovery: true,
  secondPass: 'pending',
};

const initial = useDemo.getState();
beforeEach(() => {
  useDemo.setState(initial, true);
});

/** Everything the scene and HUD animate from, at the store's current clock. */
function animatedState() {
  const s = useDemo.getState();
  const snap = getSnapshot(s);
  return { snap, flows: snap ? flowsAt(snap, s.variantByModule.M02 === 'bypass') : [] };
}

describe('run determinism (written first, spec section 13)', () => {
  it('scrubbing back to t reproduces the frame the forward pass produced', () => {
    const store = useDemo.getState();
    store.scrubTo(0);
    // Run forward to t in small ticks, as the clock would.
    const t = 41.37;
    let clock = 0;
    while (clock < t) {
      clock = Math.min(t, clock + 1 / 60);
      useDemo.getState().scrubTo(clock);
    }
    const forward = JSON.stringify(animatedState());

    useDemo.getState().resetRun();
    useDemo.getState().scrubTo(0);
    for (clock = 0; clock < 60; clock += 1 / 30) useDemo.getState().scrubTo(clock);
    useDemo.getState().scrubTo(t);
    const back = JSON.stringify(animatedState());
    expect(back).toEqual(forward);
  });

  it('sample() is pure across a sweep of times', () => {
    const schedule = buildSchedule(BASE);
    for (let t = 0; t <= schedule.total; t += 0.37) {
      expect(sample(schedule, t)).toEqual(sample(buildSchedule(BASE), t));
    }
  });
});

describe('stage timeline (spec section 7)', () => {
  it('runs a 64 s group-capture cycle', () => {
    const s = buildSchedule(BASE);
    expect(s.cycleSeconds).toBe(64);
    expect(s.segments.map((x) => x.duration)).toEqual([3, 8, 5, 14, 6, 15, 5, 4, 4]);
  });

  it('fires breakthrough at Load + 11.5 s and the four cuts at 3.5, 7, 10.5 and 14 s', () => {
    const s = buildSchedule(BASE);
    const load = s.segments.find((x) => x.stageId === 'load')!;
    const elute = s.segments.find((x) => x.stageId === 'elute')!;
    expect(s.events.find((e) => e.kind === 'breakthrough')!.at).toBe(load.start + 11.5);
    expect(s.events.filter((e) => e.kind === 'cut').map((e) => e.at - elute.start)).toEqual([3.5, 7, 10.5, 14]);
  });

  it('skips Leach entirely when solubilization is bypassed', () => {
    const s = buildSchedule({ ...BASE, leachBypassed: true });
    expect(s.segments.some((x) => x.stageId === 'leach')).toBe(false);
    expect(s.cycleSeconds).toBe(56);
  });

  it('collapses Elute to one 4 s cut for a single-target cassette: 53 s, 11 s shorter', () => {
    const s = buildSchedule({ ...BASE, resolution: 'element' });
    const elute = s.segments.find((x) => x.stageId === 'elute')!;
    expect(elute.duration).toBe(4);
    expect(s.events.filter((e) => e.kind === 'cut')).toHaveLength(1);
    expect(s.cycleSeconds).toBe(53);
    expect(buildSchedule(BASE).cycleSeconds - s.cycleSeconds).toBe(11);
  });

  it('replays Load, Wash and Elute at half duration on a second pass', () => {
    const s = buildSchedule({ ...BASE, secondPass: 'accepted' });
    expect(s.total).toBe(64 + 7 + 3 + 7.5);
    expect(s.segments.filter((x) => x.pass === 2).map((x) => x.stageId)).toEqual(['load', 'wash', 'elute']);
    expect(s.loops.some((l) => l.loop === 'second-pass')).toBe(true);
  });

  it('lights the mid-fraction recycle on cuts 2 and 3 only above 98% target purity', () => {
    expect(buildSchedule(BASE).loops.filter((l) => l.loop === 'mid-fraction')).toHaveLength(2);
    expect(buildSchedule({ ...BASE, purityTarget: 98 }).loops.filter((l) => l.loop === 'mid-fraction')).toHaveLength(0);
  });

  it('keeps reagent recovery on for the whole run unless M09 is none', () => {
    const on = buildSchedule(BASE).loops.find((l) => l.loop === 'reagent-recovery')!;
    expect([on.start, on.end]).toEqual([0, 64]);
    expect(buildSchedule({ ...BASE, reagentRecovery: false }).loops.some((l) => l.loop === 'reagent-recovery')).toBe(false);
  });

  it('turns the lead front, breakthrough and counter on at the right moments', () => {
    const s = buildSchedule(BASE);
    expect(sample(s, 27.4).breakthrough).toBe(false);
    expect(sample(s, 27.5).breakthrough).toBe(true);
    expect(sample(s, 27.5).leadFront).toBe(1);
    const regen = s.segments.find((x) => x.stageId === 'regenerate')!;
    expect(sample(s, regen.start + 1.9).counterIncremented).toBe(0);
    expect(sample(s, regen.start + 2).counterIncremented).toBe(1);
  });
});

describe('ledger (spec section 7)', () => {
  it('closes to 0.01 across the slider ranges', () => {
    for (const leach of [30, 51, 95])
      for (const capture of [70, 90, 99])
        for (const desorb of [70, 90, 99])
          for (const secondPass of [false, true])
            for (const bypass of [false, true]) {
              const { balance } = computeLedger({
                leachRecovery: leach,
                captureEfficiency: capture,
                desorptionEfficiency: desorb,
                cuts: 4,
                leachBypassed: bypass,
                secondPass,
              });
              expect(balance.closed).toBe(true);
              expect(Math.abs(balance.in - (balance.product + balance.raffinate + balance.residue))).toBeLessThanOrEqual(0.01);
            }
  });

  it('shows a dash, not a figure, where no reference exists', () => {
    const overall = computeLedger({
      leachRecovery: 60,
      captureEfficiency: 90,
      desorptionEfficiency: 90,
      cuts: 4,
      leachBypassed: false,
      secondPass: false,
    }).lines.find((l) => l.id === 'overall')!;
    expect(overall.referenceText).toBeNull();
    expect(overall.referenceFactId).toBeNull();
  });
});

describe('content invariants (spec section 10)', () => {
  it('holds all 22 facts and ten modules, each with exactly one trade-off', () => {
    expect(FACTS).toHaveLength(22);
    expect(MODULES).toHaveLength(10);
    expect(() => assertContent()).not.toThrow();
  });

  it('fails loudly, naming the module, on a demonstrated card without a fact ID', () => {
    const broken = {
      ...MODULES[3],
      cards: [{ axis: 'better', strength: 'demonstrated', claim: 'Unsourced.', factId: null }],
    } as unknown as ModuleSpec;
    expect(() => assertModule(broken)).toThrow(/M04/);
  });

  it('never loads a roadmap cassette', () => {
    const roadmap = CASSETTES.filter((c) => c.status === 'no-binder-identified');
    expect(roadmap).toHaveLength(4);
    for (const c of roadmap) {
      expect(c.cutPlan).toHaveLength(0);
      expect(() => assertLoadable(c)).toThrow();
      useDemo.getState().requestCassette(c.id);
      expect(useDemo.getState().loadedCassetteId).toBe('CAS-G1');
      expect(useDemo.getState().toast?.text).toMatch(/no binder identified/);
    }
  });

  it('previews a single-target slot as a 53 s cycle without loading it', () => {
    useDemo.getState().togglePreview('CAS-E1');
    const s = useDemo.getState();
    expect(getSchedule(s).cycleSeconds).toBe(53);
    expect(s.loadedCassetteId).toBe('CAS-G1');
    expect(getCassette('CAS-E1')!.resolution).toBe('element');
  });

  it('keeps display strings out of component files', () => {
    // Vite inlines the component sources as strings, so the test needs no Node APIs.
    const sources = import.meta.glob(['./ReeDemo.tsx', './ui/*.tsx', './fallback/*.tsx'], {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
    expect(Object.keys(sources).length).toBeGreaterThan(5);
    for (const [file, src] of Object.entries(sources)) {
      // JSX text: a letter directly after a closing '>' on the same line, outside comments.
      const offenders = src
        .split('\n')
        .filter((line) => !/^\s*(\/\/|\*|\/\*)/.test(line))
        .filter((line) => />[ \t]*[A-Za-z][^<{}]*<\//.test(line));
      expect(offenders, file).toEqual([]);
    }
  });
});

describe('view machine (spec section 5)', () => {
  it('walks overview, focus, swap and back, and ignores input mid-swap', () => {
    let v: ViewState = viewReducer({ kind: 'loading' }, { type: 'LOADED' });
    expect(v.kind).toBe('overview');
    v = viewReducer(v, { type: 'FOCUS', moduleId: 'M03' });
    expect(v).toEqual({ kind: 'module-focus', moduleId: 'M03' });
    v = viewReducer(v, { type: 'SWAP', moduleId: 'M03', incomingVariantId: 'centrifuge' });
    expect(v.kind).toBe('swap');
    expect(viewReducer(v, { type: 'OVERVIEW' })).toBe(v);
    v = viewReducer(v, { type: 'SWAP_CANCEL' });
    expect(v.kind === 'swap' && v.direction).toBe('reverse');
    v = viewReducer(v, { type: 'SWAP_END' });
    expect(v).toEqual({ kind: 'module-focus', moduleId: 'M03' });
  });

  it('commits a variant only when the swap ran forward to its end', () => {
    const store = useDemo.getState();
    store.dispatch({ type: 'LOADED' });
    store.requestVariant('M03', 'centrifuge');
    expect(useDemo.getState().view.kind).toBe('swap');
    useDemo.getState().dispatch({ type: 'SWAP_END' });
    expect(useDemo.getState().variantByModule.M03).toBe('centrifuge');

    useDemo.getState().requestVariant('M03', 'crossflow');
    useDemo.getState().dispatch({ type: 'SWAP_CANCEL' });
    useDemo.getState().dispatch({ type: 'SWAP_END' });
    expect(useDemo.getState().variantByModule.M03).toBe('centrifuge');
  });
});
