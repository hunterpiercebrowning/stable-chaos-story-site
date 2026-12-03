import type { LoopId } from '../content/types';
import type { Snapshot } from './timeline';

/**
 * Which streams are flowing at a moment of the run. The scene turns each flow
 * into pooled particles on a path between two bays; the schematic fallback
 * draws the same flows as lit connectors. Pure function of the snapshot.
 */

export type Species = 'rare-earth' | 'impurity' | 'reagent' | 'product' | 'water';

/**
 * `manifold`: the process manifold along the front of the skid.
 * `return`: a return line behind it, for reagent travelling upstream.
 * `loop`: one of the three recycle loops, lifted clear of the modules.
 */
export type Lane = 'manifold' | 'return' | 'loop';

export interface Flow {
  /** Stable key: the scene builds one path per key. */
  key: string;
  from: number;
  to: number;
  lane: Lane;
  species: Species;
  /** 0..1 share of the per-flow particle budget. */
  density: number;
  /**
   * Where along the path particles stop, 0..1 (rare earths binding in the
   * bed during Load). `null` for streams that run through.
   */
  stopAt: number | null;
  loop?: LoopId;
}

/** Species colours (spec section 7). */
export const SPECIES_COLOR: Readonly<Record<Species, string>> = {
  'rare-earth': '#1d9e75',
  impurity: '#888780',
  reagent: '#ba7517',
  product: '#7f77dd',
  water: '#378add',
};

/** Bay indices in flow order: M01 is 0, M09 is 8. */
const BAY = { M01: 0, M02: 1, M03: 2, M04: 3, M05: 4, M06: 5, M07: 6, M08: 7, M09: 8 } as const;

export const LOOP_PATHS: Readonly<Record<LoopId, { from: number; to: number }>> = {
  'mid-fraction': { from: BAY.M06, to: BAY.M04 },
  'second-pass': { from: BAY.M09, to: BAY.M03 },
  'reagent-recovery': { from: BAY.M09, to: BAY.M06 },
};

const flow = (
  from: number,
  to: number,
  lane: Lane,
  species: Species,
  density: number,
  stopAt: number | null = null,
): Flow => ({ key: `${lane}:${from}-${to}:${species}`, from, to, lane, species, density, stopAt });

export function flowsAt(snap: Snapshot, leachBypassed: boolean): Flow[] {
  if (snap.finished) return [];
  const out: Flow[] = [];
  // The second pass runs with a visibly smaller particle population.
  const scale = snap.pass === 2 ? 0.45 : 1;
  const p = snap.progress;

  switch (snap.stageId) {
    case 'leach':
      out.push(flow(BAY.M01, BAY.M02, 'manifold', 'rare-earth', 0.5), flow(BAY.M01, BAY.M02, 'manifold', 'impurity', 0.7));
      break;
    case 'clarify': {
      const from = leachBypassed ? BAY.M01 : BAY.M02;
      out.push(flow(from, BAY.M03, 'manifold', 'rare-earth', 0.5), flow(from, BAY.M03, 'manifold', 'impurity', 0.7));
      break;
    }
    case 'load':
      out.push(
        flow(BAY.M03, BAY.M04, 'manifold', 'rare-earth', 0.8 * scale, 1),
        flow(BAY.M03, BAY.M04, 'manifold', 'impurity', 0.5 * scale),
        flow(BAY.M04, BAY.M09, 'manifold', 'impurity', 0.5 * scale),
      );
      if (snap.breakthrough) out.push(flow(BAY.M04, BAY.M09, 'manifold', 'rare-earth', 0.15 * scale));
      break;
    case 'wash':
      out.push(flow(BAY.M04, BAY.M09, 'manifold', 'impurity', (1 - p * 0.85) * 0.7 * scale));
      break;
    case 'elute':
      out.push(
        flow(BAY.M06, BAY.M04, 'return', 'reagent', 0.6 * scale),
        flow(BAY.M04, BAY.M06, 'manifold', 'rare-earth', 0.7 * scale),
      );
      break;
    case 'finish':
      out.push(flow(BAY.M06, BAY.M07, 'manifold', 'product', 0.7));
      break;
    case 'regenerate':
      out.push(flow(BAY.M08, BAY.M04, 'return', 'reagent', 0.5));
      break;
    case 'raffinate':
      out.push(flow(BAY.M07, BAY.M09, 'manifold', 'impurity', 0.25));
      break;
    default:
      break;
  }

  for (const loop of snap.activeLoops) {
    const { from, to } = LOOP_PATHS[loop];
    const density = loop === 'reagent-recovery' ? 0.12 : 0.55;
    out.push({ ...flow(from, to, 'loop', 'water', density), key: `loop:${loop}`, loop });
  }
  return out;
}
