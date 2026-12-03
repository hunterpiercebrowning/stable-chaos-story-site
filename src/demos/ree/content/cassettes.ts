import type { CassetteManifest } from './types';

/**
 * The cassette catalogue (spec section 9). The available shelf is modelled on
 * published binders; the roadmap shelf holds single-target slots for binders
 * that do not exist yet. A roadmap entry carries no performance number, no
 * date and no institution, and its status has exactly one allowed value.
 *
 * Cut plans: a group cassette runs the four-cut elution the stage timeline
 * specifies. The stepped-malonate steps follow F8 (three stepped malonate
 * concentrations, then pH 1.5 hydrochloric acid). The M06 reagent choice
 * relabels the steps at run time (see `sim/timeline.ts`).
 *
 * pH windows are not given by the spec, so both bounds are `null` and render
 * as a dash.
 */
const FOUR_CUTS = [
  { index: 1, label: 'Fraction 1', reagentStep: 'Malonate step 1' },
  { index: 2, label: 'Fraction 2', reagentStep: 'Malonate step 2' },
  { index: 3, label: 'Fraction 3', reagentStep: 'Malonate step 3' },
  { index: 4, label: 'Fraction 4', reagentStep: 'pH 1.5 hydrochloric acid' },
];

const PASSTHROUGH = ['Non-rare-earth metals'];

export const AVAILABLE_CASSETTES: readonly CassetteManifest[] = [
  {
    id: 'CAS-G1',
    binder: 'Mex-LanM',
    resolution: 'group',
    targets: ['Heavy rare earths', 'Light rare earths'],
    passthrough: PASSTHROUGH,
    format: 'bead',
    supports: 'Heavy and light split',
    note: 'Similar affinity from Ce through Eu limits light-rare-earth resolution (F14)',
    cutPlan: FOUR_CUTS,
    phWindow: [null, null],
    status: 'available',
    factIds: ['F14'],
  },
  {
    id: 'CAS-G2',
    binder: 'Hans-LanM(R100K)',
    resolution: 'group',
    targets: ['Nd', 'Dy'],
    passthrough: PASSTHROUGH,
    format: 'bead',
    supports: 'Nd and Dy to individual purity',
    note: 'Binds Nd about 30-fold tighter than Dy (F9); single-stage above 98% purity (F7)',
    cutPlan: FOUR_CUTS,
    phWindow: [null, null],
    status: 'available',
    factIds: ['F9', 'F7'],
  },
  {
    id: 'CAS-G3',
    binder: 'Ortholog panel, light rare earths',
    resolution: 'group',
    targets: ['La', 'Pr'],
    passthrough: PASSTHROUGH,
    format: 'bead',
    supports: 'La and Pr separable in one stage',
    note: 'Drawn from a 621-ortholog screen with eight selectivity profiles (F12, F13)',
    cutPlan: FOUR_CUTS,
    phWindow: [null, null],
    status: 'available',
    factIds: ['F12', 'F13'],
  },
  {
    id: 'CAS-G4',
    binder: 'Whole-cell surface display',
    resolution: 'group',
    targets: ['Heavy rare earths', 'Light rare earths'],
    passthrough: PASSTHROUGH,
    format: 'whole-cell',
    supports: 'Heavy and light split',
    note: 'No protein purification or immobilization chemistry needed; ten cycles shown (F17)',
    cutPlan: FOUR_CUTS,
    phWindow: [null, null],
    status: 'available',
    factIds: ['F17'],
  },
];

const roadmap = (id: string, target: string): CassetteManifest => ({
  id,
  binder: 'No binder identified',
  resolution: 'element',
  targets: [target],
  passthrough: [],
  format: 'bead',
  supports: target,
  note: 'No binder identified',
  cutPlan: [],
  phWindow: [null, null],
  status: 'no-binder-identified',
  factIds: [],
});

export const ROADMAP_CASSETTES: readonly CassetteManifest[] = [
  roadmap('CAS-E1', 'Nd'),
  roadmap('CAS-E2', 'Dy'),
  roadmap('CAS-E3', 'Pr'),
  roadmap('CAS-E4', 'Sc'),
];

export const CASSETTES: readonly CassetteManifest[] = [...AVAILABLE_CASSETTES, ...ROADMAP_CASSETTES];

export function getCassette(id: string): CassetteManifest | undefined {
  return CASSETTES.find((c) => c.id === id);
}

/** Spec section 9, used verbatim in the roadmap panel. */
export const ROADMAP_COPY =
  'A single-target cassette needs a binder that separates its target from its immediate neighbours at capture, not at elution. A 2026 screen of 621 lanmodulin orthologs found eight distinct selectivity profiles across 15 rare earths (F12), and the strongest published single-stage separations are still pairs, not single elements (F7, F13). This slot exists so that when such a binder is characterised, it becomes a catalogue entry rather than a redesign.';

export const ROADMAP_COPY_FACTS = ['F12', 'F7', 'F13'] as const;

/** The drawer footer: how a cassette enters the catalogue. */
export const CATALOGUE_STEPS: readonly string[] = [
  'A binder is characterised and its selectivity profile measured.',
  'The profile becomes a manifest: resolution, targets, passthrough, cut plan, pH window, format.',
  'The manifest is validated against the chassis contract.',
  'The cassette appears in the drawer. No hardware change, no process redesign.',
];
