import type { Feedstock } from './types';

/**
 * The M01 feedstock selector, in the spec's order; the first entry is the
 * default on load (an open item for the author, spec section 13).
 *
 * `phase` and `requiresLeach` follow from each label (a leachate or drainage
 * is already a liquor). The spec gives no compositions, so `composition` is
 * empty everywhere and the feed composition bars render as a spec gap.
 */
export const FEEDSTOCKS: readonly Feedstock[] = [
  { id: 'magnet-swarf', label: 'Magnet swarf', phase: 'solid', requiresLeach: true, composition: [] },
  { id: 'nimh-black-mass', label: 'NiMH black mass', phase: 'solid', requiresLeach: true, composition: [] },
  { id: 'e-waste-concentrate', label: 'E-waste concentrate', phase: 'solid', requiresLeach: true, composition: [] },
  { id: 'coal-fly-ash-leachate', label: 'Coal fly ash leachate', phase: 'liquor', requiresLeach: false, composition: [] },
  { id: 'acid-mine-drainage', label: 'Acid mine drainage', phase: 'liquor', requiresLeach: false, composition: [] },
  { id: 'spent-fcc-catalyst', label: 'Spent FCC catalyst', phase: 'solid', requiresLeach: true, composition: [] },
];

export function getFeedstock(id: string): Feedstock {
  return FEEDSTOCKS.find((f) => f.id === id) ?? FEEDSTOCKS[0];
}
