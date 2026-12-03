/**
 * The Vision & Strategy page's section tracking, as a pure state machine: no
 * DOM, no timers, no module state. `useActiveSection` feeds it scroll,
 * visibility and nav signals; it decides which events to emit.
 *
 * It speaks the deck's event vocabulary (build-plans/08 §3.3) with the deck's
 * prop names (`layerId`, `nodeId`, `via`, `dwellMs`; see FocusFrame.tsx), so
 * `/api/track`, the events table and the admin read both surfaces alike.
 *
 * A section only counts once the reader has settled on it: it must stay active
 * for `settleMs` before its `node_focus` goes out. Sections crossed on the way
 * somewhere else (a nav link smooth-scrolling past three of them) produce no
 * events at all. Until the next section settles, the last settled one stays
 * "open but left": its blur is held back so that a quick there-and-back
 * (A → B → A inside the threshold) continues A as one visit.
 *
 * Invariants:
 * - every `node_focus` is closed by exactly one `node_blur` for the same node
 *   before the next `node_focus` is emitted;
 * - `dwellMs` runs from the moment the section became active (not from when
 *   it settled) to the moment the reader left it (not to when the blur was
 *   sent), and `via` is decided at that same first moment;
 * - a section is only open while the tab is visible, so `dwellMs` never
 *   includes hidden time and a backgrounded tab banks nothing;
 * - a section still pending when the tab hides or the page unmounts gets nothing;
 * - nothing is emitted before `start()` or after `stop()`.
 */

export type SectionVia = 'scroll' | 'nav';

/** A type alias, not an interface, so it is assignable to `track`'s `TrackProps` record. */
export type SectionEventProps = {
  layerId: string;
  nodeId?: string;
  via?: SectionVia;
  dwellMs?: number;
};

export interface SectionTrackerOptions {
  layerId: string;
  /** The section assumed active until the first measurement says otherwise. */
  initialNodeId: string;
  emit: (name: 'layer_view' | 'node_focus' | 'node_blur', props: SectionEventProps) => void;
  /** Push the queue out now; called after the blur that a hidden tab forces. */
  flush?: () => void;
  now?: () => number;
  /** How long after a hash-link click a section change still counts as `nav`. */
  navWindowMs?: number;
  /** How long a section must stay active before it counts as viewed. */
  settleMs?: number;
  /** Run `fn` after `ms`; returns a cancel. Defaults to `setTimeout`. */
  setTimer?: (fn: () => void, ms: number) => () => void;
}

export interface SectionTracker {
  /** Emit `layer_view` and begin settling on the current section (if the tab is visible). Idempotent. */
  start(visible?: boolean): void;
  /** The scroll position picked a section. Before `start()` this only records it. */
  setActive(nodeId: string): void;
  /** An in-page hash link was used; sections that become active in the next window are `via: 'nav'`. */
  noteNav(): void;
  /** Tab hidden or page unloading: close the open section, drop a pending one, flush. Idempotent. */
  hide(): void;
  /** Tab visible again: begin settling on the current section with a fresh clock. Idempotent. */
  show(): void;
  /** Unmount: close the open section and go inert. */
  stop(): void;
  /** The active section's node id, settled or not (for heartbeats). */
  current(): string;
}

export const NAV_WINDOW_MS = 1_500;
export const SETTLE_MS = 800;

const defaultSetTimer = (fn: () => void, ms: number) => {
  const id = setTimeout(fn, ms);
  return () => clearTimeout(id);
};

export function createSectionTracker(options: SectionTrackerOptions): SectionTracker {
  const { layerId, emit, flush } = options;
  const now = options.now ?? Date.now;
  const navWindowMs = options.navWindowMs ?? NAV_WINDOW_MS;
  const settleMs = options.settleMs ?? SETTLE_MS;
  const setTimer = options.setTimer ?? defaultSetTimer;

  let active = options.initialNodeId;
  let state: 'idle' | 'running' | 'stopped' = 'idle';
  let visible = true;
  /** The settled section whose `node_focus` is out and whose `node_blur` is not. */
  let open: { nodeId: string; at: number } | null = null;
  /** When the reader moved off `open` to a section that has not settled yet. */
  let leftAt: number | null = null;
  /** The active section while it waits out the settle threshold. */
  let pending: { nodeId: string; at: number; via: SectionVia } | null = null;
  let cancelTimer: (() => void) | undefined;
  let navAt: number | null = null;

  const via = (): SectionVia => (navAt !== null && now() - navAt <= navWindowMs ? 'nav' : 'scroll');

  const clearPending = () => {
    cancelTimer?.();
    cancelTimer = undefined;
    pending = null;
  };

  /** Blur the open section; its dwell ends when the reader left it, or now if they are still on it. */
  const closeOpen = () => {
    if (!open) return;
    const dwellMs = Math.max(0, (leftAt ?? now()) - open.at);
    const { nodeId } = open;
    open = null;
    leftAt = null;
    emit('node_blur', { layerId, nodeId, dwellMs });
  };

  const settle = () => {
    if (!pending) return;
    const p = pending;
    clearPending();
    closeOpen();
    open = { nodeId: p.nodeId, at: p.at };
    emit('node_focus', { layerId, nodeId: p.nodeId, via: p.via });
  };

  /** Timers can run late (throttling), so every signal first settles a pending section that is due. */
  const settleIfDue = () => {
    if (pending && now() - pending.at >= settleMs) settle();
  };

  const onTimer = () => {
    cancelTimer = undefined;
    if (state !== 'running' || !pending) return;
    const remaining = settleMs - (now() - pending.at);
    if (remaining <= 0) settle();
    else cancelTimer = setTimer(onTimer, remaining);
  };

  /** `nodeId` just became the active section in a visible tab. */
  const begin = (nodeId: string) => {
    clearPending();
    if (open && open.nodeId === nodeId) {
      // Back on the open section before anything else settled: the visit continues.
      leftAt = null;
      return;
    }
    if (open && leftAt === null) leftAt = now();
    pending = { nodeId, at: now(), via: via() };
    cancelTimer = setTimer(onTimer, settleMs);
  };

  return {
    start(isVisible = true) {
      if (state !== 'idle') return;
      state = 'running';
      visible = isVisible;
      emit('layer_view', { layerId });
      if (visible) begin(active);
    },
    setActive(nodeId) {
      if (nodeId === active) return;
      if (state !== 'running') {
        if (state === 'idle') active = nodeId;
        return;
      }
      settleIfDue();
      active = nodeId;
      if (visible) begin(nodeId);
    },
    noteNav() {
      navAt = now();
    },
    hide() {
      if (state !== 'running' || !visible) return;
      settleIfDue();
      visible = false;
      clearPending();
      closeOpen();
      flush?.();
    },
    show() {
      if (state !== 'running' || visible) return;
      visible = true;
      begin(active);
    },
    stop() {
      if (state === 'running') {
        settleIfDue();
        clearPending();
        closeOpen();
      }
      state = 'stopped';
    },
    current: () => active,
  };
}
