import type { RunStage } from './types';

/**
 * The group-capture cycle (spec section 7), 64 s at 1x. Durations and
 * in-stage event times are fixed here and nowhere else.
 */
export const STAGES: readonly RunStage[] = [
  { id: 'profile', moduleId: 'M10', label: 'Profile', durationSeconds: 3, keyEvent: 'Feed composition bars fill; recipe is generated and shown' },
  { id: 'leach', moduleId: 'M02', label: 'Leach', durationSeconds: 8, keyEvent: 'Skipped entirely if the solubilization variant is bypass' },
  { id: 'clarify', moduleId: 'M03', label: 'Clarify', durationSeconds: 5, keyEvent: 'Solids settle; guard bed darkens progressively' },
  { id: 'load', moduleId: 'M04', label: 'Load', durationSeconds: 14, keyEvent: 'Breakthrough fires; lead and lag columns switch' },
  { id: 'wash', moduleId: 'M05', label: 'Wash', durationSeconds: 6, keyEvent: 'Grey impurity particles exit to raffinate' },
  { id: 'elute', moduleId: 'M06', label: 'Elute', durationSeconds: 15, keyEvent: 'Four fraction cuts' },
  { id: 'finish', moduleId: 'M07', label: 'Finish', durationSeconds: 5, keyEvent: 'Precipitation haze, then calcine glow, then oxide' },
  { id: 'regenerate', moduleId: 'M08', label: 'Regenerate', durationSeconds: 4, keyEvent: 'Cassette cycle counter increments' },
  { id: 'raffinate', moduleId: 'M09', label: 'Raffinate', durationSeconds: 4, keyEvent: 'Second-pass decision presented; user may accept or decline' },
];

/** Breakthrough, in seconds after the start of Load. */
export const BREAKTHROUGH_AT = 11.5;
/** Cut spacing on a group elution: cuts at 3.5, 7, 10.5 and 14 s for four cuts. */
export const ELUTE_CUT_SPAN = 14;
/** A single-target cassette's elution: one cut, 4 s, a 53 s cycle. */
export const ELEMENT_ELUTE_SECONDS = 4;
export const ELEMENT_CUT_AT = 3.5;
/** Mid-fraction recycle fires on cuts 2 and 3 above this purity target. */
export const MID_FRACTION_PURITY_THRESHOLD = 98;
/** How long each mid-fraction recycle stays lit after its cut. */
export const MID_FRACTION_WINDOW = 2.5;
/** Cassette cycle counter increments this far into Regenerate. */
export const REGEN_COUNT_AT = 2;
