/**
 * The demo's data schema (spec section 10). Every string the demo renders
 * lives in a typed constant under `src/demos/ree/content/`; components read
 * these and never carry domain copy of their own.
 */

/** F1 to F22. A closed union, so a card citing a fact that does not exist fails the type check. */
export type FactId =
  | 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | 'F7' | 'F8' | 'F9' | 'F10' | 'F11'
  | 'F12' | 'F13' | 'F14' | 'F15' | 'F16' | 'F17' | 'F18' | 'F19' | 'F20' | 'F21' | 'F22';
export type Axis = 'cleaner' | 'faster' | 'cheaper' | 'better';
export type Strength = 'demonstrated' | 'design-intent' | 'open-question';

export interface Fact {
  id: FactId;
  statement: string;
  sourceName: string;
  sourceUrl: string;
}

/**
 * The honesty gate, enforced by the type checker: a `demonstrated` card
 * without a fact ID does not compile, so `npm run build` (which runs `tsc -b`)
 * fails on it. `state/invariants.ts` repeats the check at runtime with the
 * module ID in the error, for content that arrives any other way.
 */
export type AdvantageCard = {
  axis: Axis;
  claim: string;
} & (
  | { strength: 'demonstrated'; factId: FactId }
  | { strength: 'design-intent' | 'open-question'; factId: null }
);

export interface TradeOff {
  statement: string;
  factIds: FactId[];
}

export interface ModuleVariant {
  id: string;
  label: string;
  bypassesModule: boolean;
}

export interface ModuleControl {
  kind: 'select' | 'slider' | 'toggle' | 'editor';
  id: string;
  label: string;
  options?: string[];
  /** Display labels for `options`, same order; the option id is shown when absent. */
  optionLabels?: string[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  defaultValue: string | number | boolean;
}

/** One part inside a module, named for the hover callout. */
export interface InternalPart {
  id: string;
  name: string;
  /**
   * The one line the callout shows, taken from the module's content pack
   * (its animation or "does" copy). `null` where the pack says nothing about
   * the part; the callout then shows the name only and logs a spec gap.
   */
  note: string | null;
}

export type ModuleId = `M${string}`;

export interface ModuleSpec {
  id: ModuleId;
  name: string;
  bayIndex: number | null;
  does: string;
  replaces: string;
  internals: InternalPart[];
  animationNotes: string;
  cards: AdvantageCard[];
  tradeOff: TradeOff;
  controls: ModuleControl[];
  readouts: { id: string; label: string; unit: string | null }[];
  variants: ModuleVariant[];
  /** Two-row comparison strip: relative, illustrative, never numeric on screen. */
  comparison: { conventional: number; module: number; label: string };
}

export type CassetteFormat = 'bead' | 'membrane' | 'monolith' | 'whole-cell';

export interface CassetteManifest {
  id: string;
  binder: string;
  resolution: 'group' | 'element';
  targets: string[];
  passthrough: string[];
  format: CassetteFormat;
  /** The "cuts it supports" column, as written in the catalogue. */
  supports: string;
  note: string;
  cutPlan: { index: number; label: string; reagentStep: string }[];
  /** `null` bounds are spec gaps and render as a dash. */
  phWindow: [number | null, number | null];
  status: 'available' | 'no-binder-identified';
  factIds: FactId[];
}

export interface Feedstock {
  id: string;
  label: string;
  phase: 'solid' | 'slurry' | 'liquor';
  requiresLeach: boolean;
  /** Empty: the spec gives no compositions, so the bars render as a spec gap. */
  composition: { species: string; fraction: number }[];
}

export type StageId =
  | 'profile'
  | 'leach'
  | 'clarify'
  | 'load'
  | 'wash'
  | 'elute'
  | 'finish'
  | 'regenerate'
  | 'raffinate';

export interface RunStage {
  id: StageId;
  moduleId: ModuleId;
  label: string;
  durationSeconds: number;
  keyEvent: string;
}

export type LoopId = 'mid-fraction' | 'second-pass' | 'reagent-recovery';

export interface LedgerLine {
  id: string;
  label: string;
  modelled: number;
  unit: string;
  referenceText: string | null;
  referenceFactId: FactId | null;
}
