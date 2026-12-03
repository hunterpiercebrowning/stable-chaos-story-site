/**
 * The Vision & Strategy page's section catalogue: the one list the page nav,
 * the section tracker and the admin timeline all read.
 *
 * Tracking reuses the deck's event vocabulary so the server, the D1 schema and
 * the admin aggregations need no change: the page is one "layer"
 * (`VISION_LAYER_ID`) and each section is a "node" (`nodeId`). The `vision-`
 * prefix keeps these ids clear of the deck's node ids, which live on in old
 * events and under `/deck`.
 *
 * Ids are stable: they are written into the events table. Titles may change.
 */

export const VISION_LAYER_ID = 'vision';
export const VISION_LAYER_TITLE = 'Vision & Strategy';

export interface VisionSection {
  /** DOM id and URL hash (`#s01`). */
  id: string;
  /** Tracking id, stored as `node_id` in the events table. */
  nodeId: string;
  /** `'01'`…`'09'`; empty for the overview. */
  number: string;
  title: string;
}

const section = (id: string, number: string, title: string): VisionSection => ({
  id,
  nodeId: `${VISION_LAYER_ID}-${id}`,
  number,
  title,
});

export const VISION_SECTIONS: readonly VisionSection[] = [
  section('home', '', 'Overview'),
  section('s01', '01', 'Our Perspective'),
  section('s02', '02', 'What We Are Building'),
  section('s03', '03', 'What We Believe'),
  section('s04', '04', 'How We Create Value'),
  section('s05', '05', 'How We Operate'),
  section('s06', '06', 'Complementary By Design'),
  section('s07', '07', 'Where We Focus'),
  section('s08', '08', 'How We Allocate Capital'),
  section('s09', '09', 'Our Long-Term Vision'),
];

/** `01 · Our Perspective`; just `Overview` for the unnumbered one. */
export function sectionLabel(s: VisionSection): string {
  return s.number ? `${s.number} · ${s.title}` : s.title;
}

const BY_NODE_ID = new Map(VISION_SECTIONS.map((s) => [s.nodeId, s]));

export function getVisionSectionByNodeId(nodeId: string | null | undefined): VisionSection | undefined {
  return nodeId ? BY_NODE_ID.get(nodeId) : undefined;
}
