import type * as THREE from 'three';
import type { CassetteManifest } from '../../content/types';
import type { Snapshot } from '../../sim/timeline';
import type { Materials } from '../materials';

/**
 * The contract between a module shell (scene/module.ts) and its internals
 * (scene/internals/Mxx.ts). Internals are hidden until drill-down, so they
 * may be richer than the idle scene, within the 500,000-triangle budget for
 * one opened module.
 *
 * Local frame: origin at the bay centre on the deck, Y up, +Z toward the
 * default camera (the viewport face), +X downstream. Everything must fit the
 * housing interior: x in [-0.42, 0.42], y in [0.06, 1.58], z in [-0.58, 0.58].
 */
export interface InternalsContext {
  /** The run snapshot at the draw time, or `null` with no run active. */
  snap: Snapshot | null;
  /**
   * A monotonic animation time in seconds for idle motion (impellers turning
   * and so on). During a run it is the run's draw time, so scrubbing
   * reproduces the frame; with no run it is a free-running clock.
   */
  time: number;
  /** This module's current variant id (see content/modules.ts). */
  variantId: string;
  /** The cassette in M04, or the roadmap cassette being previewed. */
  cassette: CassetteManifest;
  /** Fraction collector receivers to show in M06: the cut count, or 1 for a single-target preview. */
  receivers: number;
  /** Mid-fraction recycle, second pass and so on are active. */
  loops: readonly string[];
  reducedMotion: boolean;
}

export interface InternalsBuild {
  group: THREE.Group;
  /**
   * The named parts, one per `internals` entry in the module's content (same
   * ids), for the hover callout. Several meshes can belong to one part: pass
   * the part's parent object.
   */
  parts: { partId: string; object: THREE.Object3D }[];
  /** Called every frame while the internals are visible. Must be a pure function of `ctx`. */
  update(ctx: InternalsContext): void;
  dispose(): void;
}

export type InternalsFactory = (materials: Materials) => InternalsBuild;
