import type { LedgerLine } from '../content/types';

/**
 * The HUD ledger (spec section 7). The modelled column is the user's own
 * scenario from the sliders; the reference column is a published figure with
 * its fact ID, or a dash where none exists. The demo never asserts a
 * performance number of its own.
 *
 * The mass balance runs on a normalised input of 100 relative units:
 *   residue   = what the leach left in the solid
 *   product   = leached × captured × desorbed (plus a second pass, if run)
 *   raffinate = what capture missed, plus what desorption left on the bed
 *               (stripped at regeneration and routed to the raffinate loop)
 */

export interface LedgerInputs {
  /** %, 30 to 95. Ignored (100) when solubilization is bypassed: the feed is already a liquor. */
  leachRecovery: number;
  /** %, 70 to 99. */
  captureEfficiency: number;
  /** %, 70 to 99. */
  desorptionEfficiency: number;
  /** 1 to 6. */
  cuts: number;
  leachBypassed: boolean;
  secondPass: boolean;
}

export const LEDGER_LIMITS = {
  leachRecovery: { min: 30, max: 95, step: 1 },
  captureEfficiency: { min: 70, max: 99, step: 1 },
  desorptionEfficiency: { min: 70, max: 99, step: 1 },
  cuts: { min: 1, max: 6, step: 1 },
} as const;

/**
 * Starting positions for the scenario sliders: the midpoint of each range
 * (rounded down). The spec sets the ranges but not these; they are a user
 * scenario, not a claim, and are flagged for the author in the build log.
 */
export const LEDGER_DEFAULTS = {
  leachRecovery: 62,
  captureEfficiency: 84,
  desorptionEfficiency: 84,
} as const;

export const BALANCE_INPUT = 100;
export const BALANCE_TOLERANCE = 0.01;

export interface Balance {
  in: number;
  product: number;
  raffinate: number;
  residue: number;
  discrepancy: number;
  closed: boolean;
}

export interface Ledger {
  lines: LedgerLine[];
  overallRecovery: number;
  balance: Balance;
}

export function computeLedger(inputs: LedgerInputs): Ledger {
  const leach = inputs.leachBypassed ? 1 : inputs.leachRecovery / 100;
  const capture = inputs.captureEfficiency / 100;
  const desorb = inputs.desorptionEfficiency / 100;

  const inflow = BALANCE_INPUT;
  const residue = inflow * (1 - leach);
  const leached = inflow * leach;
  const missed = leached * (1 - capture);
  const firstProduct = leached * capture * desorb;
  const leftOnBed = leached * capture * (1 - desorb);
  // A second pass sends what capture missed back through capture and elution once.
  const secondProduct = inputs.secondPass ? missed * capture * desorb : 0;
  const product = firstProduct + secondProduct;
  const raffinate = missed - secondProduct + leftOnBed;

  const discrepancy = inflow - (product + raffinate + residue);
  const closed = Math.abs(discrepancy) <= BALANCE_TOLERANCE;
  const overallRecovery = (product / inflow) * 100;

  const lines: LedgerLine[] = [
    {
      id: 'leach',
      label: 'Leach recovery',
      modelled: leach * 100,
      unit: '%',
      referenceText: '51% continuous, bioleach on spent catalyst',
      referenceFactId: 'F19',
    },
    {
      id: 'capture',
      label: 'Capture efficiency',
      modelled: inputs.captureEfficiency,
      unit: '%',
      referenceText: 'Column capacity used about 90%',
      referenceFactId: 'F5',
    },
    {
      id: 'desorption',
      label: 'Desorption efficiency',
      modelled: inputs.desorptionEfficiency,
      unit: '%',
      referenceText: 'Better than 90%',
      referenceFactId: 'F6',
    },
    {
      id: 'resolution',
      label: 'Fraction resolution',
      modelled: inputs.cuts,
      unit: 'cuts',
      referenceText: '87% of feed into individual elements at 96% or better',
      referenceFactId: 'F10',
    },
    {
      id: 'overall',
      label: 'Overall recovery',
      modelled: overallRecovery,
      unit: '%',
      referenceText: null,
      referenceFactId: null,
    },
  ];

  return {
    lines,
    overallRecovery,
    balance: { in: inflow, product, raffinate, residue, discrepancy, closed },
  };
}

/** Two decimals, the precision the balance is asserted to. */
export const fmt2 = (n: number) => n.toFixed(2);
