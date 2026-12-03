import {
  BREAKTHROUGH_AT,
  ELEMENT_CUT_AT,
  ELEMENT_ELUTE_SECONDS,
  ELUTE_CUT_SPAN,
  MID_FRACTION_PURITY_THRESHOLD,
  MID_FRACTION_WINDOW,
  REGEN_COUNT_AT,
  STAGES,
} from '../content/stages';
import type { LoopId, ModuleId, StageId } from '../content/types';

/**
 * The run engine. A run is a pure function of its configuration and one
 * clock: `buildSchedule(config)` lays out the stages, events and loop windows,
 * and `sample(schedule, t)` returns every animated value at time `t`. Nothing
 * accumulates outside the clock, so scrubbing backwards reproduces the frame
 * the forward pass produced, exactly.
 */

export type SecondPass = 'pending' | 'accepted' | 'declined';

export interface RunConfig {
  /** M02 variant is `bypass`: the Leach stage is skipped entirely. */
  leachBypassed: boolean;
  /** The loaded cassette's resolution; `element` collapses Elute to one 4 s cut. */
  resolution: 'group' | 'element';
  /** M06 cuts, 1 to 6. Four cuts land at 3.5, 7, 10.5 and 14 s. */
  cuts: number;
  /** M06 target cut purity, %. Above 98 the mid-fraction recycle fires on cuts 2 and 3. */
  purityTarget: number;
  leadLag: boolean;
  /** M09 variant is not `none`: reagent recovery trickles for the whole run. */
  reagentRecovery: boolean;
  secondPass: SecondPass;
}

export interface Segment {
  index: number;
  stageId: StageId;
  /** Index into STAGES, which the HUD and rail use to name the stage. */
  stageIndex: number;
  moduleId: ModuleId;
  label: string;
  start: number;
  duration: number;
  /** 1 for the main cycle; 2 for the raffinate second-pass replay. */
  pass: 1 | 2;
}

export type EventKind =
  | 'stage'
  | 'skip'
  | 'recipe'
  | 'breakthrough'
  | 'cut'
  | 'loop'
  | 'haze'
  | 'calcine'
  | 'oxide'
  | 'counter'
  | 'decision'
  | 'complete';

export interface RunEvent {
  at: number;
  kind: EventKind;
  /** Stage label, cut number, loop id: whatever the label needs. */
  stageId: StageId | null;
  pass: 1 | 2;
  cut?: number;
  cuts?: number;
  loop?: LoopId;
  leadLag?: boolean;
}

export interface LoopWindow {
  loop: LoopId;
  start: number;
  end: number;
}

export interface Schedule {
  config: RunConfig;
  segments: Segment[];
  events: RunEvent[];
  loops: LoopWindow[];
  total: number;
  /** The single cycle length, without a second pass: 64 s, 56 s bypassed, 53 s single-target. */
  cycleSeconds: number;
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

/** Cut times within an Elute segment of `duration`, for the configured cuts. */
export function cutTimes(config: RunConfig, scale = 1): number[] {
  if (config.resolution === 'element') return [ELEMENT_CUT_AT * scale];
  const n = Math.max(1, Math.min(6, Math.round(config.cuts)));
  return Array.from({ length: n }, (_, i) => round3(((ELUTE_CUT_SPAN * (i + 1)) / n) * scale));
}

function stageDuration(stageId: StageId, config: RunConfig): number {
  const stage = STAGES.find((s) => s.id === stageId)!;
  if (stageId === 'elute' && config.resolution === 'element') return ELEMENT_ELUTE_SECONDS;
  return stage.durationSeconds;
}

export function buildSchedule(config: RunConfig): Schedule {
  const segments: Segment[] = [];
  const events: RunEvent[] = [];
  const loops: LoopWindow[] = [];
  let t = 0;

  const push = (stageIndex: number, pass: 1 | 2, scale: number) => {
    const stage = STAGES[stageIndex];
    const duration = round3(stageDuration(stage.id, config) * scale);
    const seg: Segment = {
      index: segments.length,
      stageId: stage.id,
      stageIndex,
      moduleId: stage.moduleId,
      label: stage.label,
      start: round3(t),
      duration,
      pass,
    };
    segments.push(seg);
    events.push({ at: seg.start, kind: 'stage', stageId: stage.id, pass });
    addStageEvents(seg, config, scale, events, loops);
    t += duration;
  };

  STAGES.forEach((stage, i) => {
    if (stage.id === 'leach' && config.leachBypassed) {
      events.push({ at: round3(t), kind: 'skip', stageId: 'leach', pass: 1 });
      return;
    }
    push(i, 1, 1);
  });
  const cycleSeconds = round3(t);

  if (config.secondPass === 'accepted') {
    const secondStart = round3(t);
    for (const id of ['load', 'wash', 'elute'] as const) push(STAGES.findIndex((s) => s.id === id), 2, 0.5);
    loops.push({ loop: 'second-pass', start: secondStart, end: round3(t) });
    events.push({ at: secondStart, kind: 'loop', loop: 'second-pass', stageId: 'load', pass: 2 });
  }

  const total = round3(t);
  if (config.reagentRecovery) {
    loops.push({ loop: 'reagent-recovery', start: 0, end: total });
    events.push({ at: 0, kind: 'loop', loop: 'reagent-recovery', stageId: 'profile', pass: 1 });
  }
  events.push({ at: total, kind: 'complete', stageId: null, pass: 1 });

  // Stable order: by time, then insertion order (Array.prototype.sort is stable).
  events.sort((a, b) => a.at - b.at);
  return { config, segments, events, loops, total, cycleSeconds };
}

function addStageEvents(seg: Segment, config: RunConfig, scale: number, events: RunEvent[], loops: LoopWindow[]) {
  const at = (local: number) => round3(seg.start + local);
  const base = { stageId: seg.stageId, pass: seg.pass };
  switch (seg.stageId) {
    case 'profile':
      events.push({ ...base, at: at(seg.duration), kind: 'recipe' });
      break;
    case 'load':
      events.push({ ...base, at: at(BREAKTHROUGH_AT * scale), kind: 'breakthrough', leadLag: config.leadLag });
      break;
    case 'elute': {
      const times = cutTimes(config, scale);
      times.forEach((local, i) => {
        const cut = i + 1;
        events.push({ ...base, at: at(local), kind: 'cut', cut, cuts: times.length });
        if (
          seg.pass === 1 &&
          config.resolution === 'group' &&
          (cut === 2 || cut === 3) &&
          config.purityTarget > MID_FRACTION_PURITY_THRESHOLD
        ) {
          loops.push({ loop: 'mid-fraction', start: at(local), end: at(local + MID_FRACTION_WINDOW) });
          events.push({ ...base, at: at(local), kind: 'loop', loop: 'mid-fraction' });
        }
      });
      break;
    }
    case 'finish':
      events.push({ ...base, at: at(0), kind: 'haze' });
      events.push({ ...base, at: at(seg.duration / 3), kind: 'calcine' });
      events.push({ ...base, at: at((seg.duration * 2) / 3), kind: 'oxide' });
      break;
    case 'regenerate':
      events.push({ ...base, at: at(REGEN_COUNT_AT), kind: 'counter' });
      break;
    case 'raffinate':
      events.push({ ...base, at: at(0), kind: 'decision' });
      break;
    default:
      break;
  }
}

/* ────────────────────────────────────────────────────────────
   Sampling
   ──────────────────────────────────────────────────────────── */

export interface Snapshot {
  t: number;
  total: number;
  /** Index into `schedule.segments`; -1 before the run has started (never, t clamps to 0). */
  segment: number;
  stageId: StageId;
  stageIndex: number;
  moduleId: ModuleId;
  pass: 1 | 2;
  /** Seconds into the current segment, and 0..1 of it. */
  local: number;
  progress: number;
  finished: boolean;
  activeLoops: LoopId[];
  /** Events with `at <= t`. */
  firedEvents: number;

  /** M10: feed profile bars, 0..1. */
  profile: number;
  /** M02: leach progress, 0..1 (0 when bypassed). */
  leach: number;
  /** M03: guard bed saturation, 0..1; solids settled, 0..1. */
  guard: number;
  settled: number;
  /** M04: loading front in the lead and lag beds, 0..1 (top to bottom). */
  leadFront: number;
  lagFront: number;
  /** M04: lead and lag have swapped (carousel indexed), with the index motion 0..1. */
  carouselIndex: number;
  breakthrough: boolean;
  /** Bound rare-earth inventory on the cassette, 0..1: drives the bed colour. */
  bedLoad: number;
  /** M05: wash progress, 0..1. */
  wash: number;
  /** M06: elute progress, cuts completed, and the collector index motion. */
  elute: number;
  cutsDone: number;
  cutsTotal: number;
  /** M07: haze, calcine glow and oxide fill, each 0..1. */
  haze: number;
  glow: number;
  oxide: number;
  /** M08: regeneration progress, 0..1; 1 once the counter has incremented this run. */
  regen: number;
  counterIncremented: 0 | 1;
  /** M09: raffinate progress, 0..1; the decision is on screen. */
  raffinate: number;
  decisionOpen: boolean;
  /** M01: intake motion, 0..1 across Profile and Leach. */
  intake: number;
}

/** How far the lag bed's front travels before Load ends, and the lead bed's share of bound inventory. */
const LAG_FRONT_MAX = 0.35;
const LEAD_SHARE = 0.8;

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);

function progressOf(schedule: Schedule, t: number, stageId: StageId, pass: 1 | 2 = 1): number {
  const seg = schedule.segments.find((s) => s.stageId === stageId && s.pass === pass);
  if (!seg) return 0;
  return clamp01((t - seg.start) / seg.duration);
}

function segmentAt(schedule: Schedule, t: number): Segment {
  const segs = schedule.segments;
  for (let i = segs.length - 1; i >= 0; i--) if (t >= segs[i].start) return segs[i];
  return segs[0];
}

export function sample(schedule: Schedule, rawT: number): Snapshot {
  const t = Math.max(0, Math.min(schedule.total, rawT));
  const seg = segmentAt(schedule, t);
  const local = Math.min(seg.duration, t - seg.start);
  const finished = t >= schedule.total;
  const { config } = schedule;

  const activeLoops: LoopId[] = [];
  for (const w of schedule.loops) {
    if (t >= w.start && t < w.end && !activeLoops.includes(w.loop)) activeLoops.push(w.loop);
  }
  // The loops keep a stable order for the HUD.
  activeLoops.sort();

  let firedEvents = 0;
  for (const e of schedule.events) if (e.at <= t) firedEvents++;

  // Pass 2 (second pass) overrides the capture values while it runs.
  const inPass2 = seg.pass === 2;
  const pass: 1 | 2 = inPass2 ? 2 : 1;
  const load = progressOf(schedule, t, 'load', pass);
  const loadSeg = schedule.segments.find((s) => s.stageId === 'load' && s.pass === pass);
  const btLocal = loadSeg ? BREAKTHROUGH_AT * (loadSeg.duration / (STAGES.find((s) => s.id === 'load')!.durationSeconds)) : 0;
  const loadLocal = loadSeg ? clamp01((t - loadSeg.start) / loadSeg.duration) * loadSeg.duration : 0;
  const leadFront = loadSeg ? clamp01(loadLocal / btLocal) : 0;
  const breakthrough = loadSeg ? loadLocal >= btLocal && t >= loadSeg.start : false;
  const lagFront =
    config.leadLag && loadSeg && breakthrough ? clamp01((loadLocal - btLocal) / (loadSeg.duration - btLocal)) * LAG_FRONT_MAX : 0;
  const carouselIndex = config.leadLag && breakthrough ? clamp01((loadLocal - btLocal) / 1.2) : 0;

  const wash = progressOf(schedule, t, 'wash', pass);
  const elute = progressOf(schedule, t, 'elute', pass);
  const eluteSeg = schedule.segments.find((s) => s.stageId === 'elute' && s.pass === pass);
  const times = eluteSeg ? cutTimes(config, pass === 2 ? 0.5 : 1) : [];
  const cutsDone = eluteSeg ? times.filter((c) => t >= eluteSeg.start + c).length : 0;

  const regen = progressOf(schedule, t, 'regenerate');
  const regenSeg = schedule.segments.find((s) => s.stageId === 'regenerate');
  const counterIncremented: 0 | 1 = regenSeg && t >= regenSeg.start + REGEN_COUNT_AT ? 1 : 0;

  // Bound inventory: rises with the lead front, holds through wash, falls
  // across elution, and regeneration clears what elution left.
  let bedLoad = 0;
  const loaded = config.leadLag ? 1 : LEAD_SHARE;
  if (load > 0) bedLoad = leadFront * LEAD_SHARE + (lagFront / LAG_FRONT_MAX) * (1 - LEAD_SHARE);
  if (wash > 0) bedLoad = Math.max(bedLoad, loaded);
  if (elute > 0) bedLoad = loaded * (1 - 0.9 * elute);
  if (!inPass2 && regen > 0) bedLoad = bedLoad * (1 - regen);
  if (!inPass2 && progressOf(schedule, t, 'raffinate') > 0) bedLoad = 0;
  if (!inPass2 && regen >= 1) bedLoad = 0;

  const finish = progressOf(schedule, t, 'finish');
  const raffinate = progressOf(schedule, t, 'raffinate');

  return {
    t,
    total: schedule.total,
    segment: seg.index,
    stageId: seg.stageId,
    stageIndex: seg.stageIndex,
    moduleId: seg.moduleId,
    pass: seg.pass,
    local,
    progress: seg.duration > 0 ? clamp01(local / seg.duration) : 1,
    finished,
    activeLoops,
    firedEvents,
    profile: progressOf(schedule, t, 'profile'),
    leach: config.leachBypassed ? 0 : progressOf(schedule, t, 'leach'),
    guard: progressOf(schedule, t, 'clarify'),
    settled: progressOf(schedule, t, 'clarify'),
    leadFront,
    lagFront,
    carouselIndex,
    breakthrough,
    bedLoad: clamp01(bedLoad),
    wash,
    elute,
    cutsDone,
    cutsTotal: times.length || cutTimes(config).length,
    haze: clamp01(finish * 3),
    glow: clamp01(finish * 3 - 1),
    oxide: clamp01(finish * 3 - 2),
    regen,
    counterIncremented,
    raffinate,
    decisionOpen: seg.stageId === 'raffinate' && config.secondPass === 'pending' && !finished,
    intake: clamp01(t / (schedule.segments.find((s) => s.stageId === 'clarify')?.start ?? 1)),
  };
}

/** Start of the segment after the one containing `t` (for "step one stage"). */
export function nextStageStart(schedule: Schedule, t: number): number {
  for (const s of schedule.segments) if (s.start > t + 1e-6) return s.start;
  return schedule.total;
}

/** Start of the segment containing `t`. */
export function stageStartAt(schedule: Schedule, t: number): number {
  return segmentAt(schedule, Math.max(0, Math.min(schedule.total, t))).start;
}
