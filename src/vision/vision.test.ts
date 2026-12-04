import { afterEach, describe, expect, it } from 'vitest';
import { flush, pending, setTransport, toWire, track, type WireEvent } from '../lib/track';
import { SETTLE_MS, createSectionTracker, type SectionEventProps, type SectionTrackerOptions } from './sectionTracker';
import { VISION_LAYER_ID, VISION_SECTIONS, getVisionSectionByNodeId, sectionLabel } from './sections';

type Emitted = { name: string } & SectionEventProps;

/** A hand-wound clock with timers that fire, in order, as it advances. */
function fakeTime(start = 1_000) {
  let t = start;
  let timers: { at: number; fn: () => void }[] = [];
  return {
    now: () => t,
    setTimer: (fn: () => void, ms: number) => {
      const timer = { at: t + ms, fn };
      timers.push(timer);
      return () => {
        timers = timers.filter((x) => x !== timer);
      };
    },
    /** Move the clock; with `fire: false` the due timers are held back (a throttled tab). */
    advance(ms: number, { fire = true } = {}) {
      const end = t + ms;
      while (fire) {
        const next = timers.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!next) break;
        timers = timers.filter((x) => x !== next);
        t = Math.max(t, next.at);
        next.fn();
      }
      t = end;
    },
    timerCount: () => timers.length,
  };
}

/** A tracker on the fake clock, recording what it emits. */
function harness(overrides: Partial<SectionTrackerOptions> = {}) {
  const events: Emitted[] = [];
  const time = fakeTime();
  let flushes = 0;
  const tracker = createSectionTracker({
    layerId: VISION_LAYER_ID,
    initialNodeId: 'vision-home',
    emit: (name, props) => events.push({ name, ...props }),
    flush: () => {
      flushes++;
    },
    now: time.now,
    setTimer: time.setTimer,
    ...overrides,
  });
  return {
    tracker,
    events,
    time,
    names: () => events.map((e) => e.name),
    flushes: () => flushes,
    advance: time.advance,
    /** Start and let the initial section settle. */
    startSettled() {
      tracker.start();
      time.advance(SETTLE_MS);
    },
  };
}

/** Every focus is closed by a blur for the same node before the next focus opens. */
function expectPaired(events: Emitted[], { allowOpen = false } = {}) {
  let open: string | undefined;
  for (const e of events) {
    if (e.name === 'node_focus') {
      expect(open, `focus on ${e.nodeId} while ${open} is open`).toBeUndefined();
      open = e.nodeId;
    } else if (e.name === 'node_blur') {
      expect(e.nodeId).toBe(open);
      open = undefined;
    }
  }
  if (!allowOpen) expect(open).toBeUndefined();
}

afterEach(() => {
  flush();
  setTransport(() => true);
});

describe('vision sections', () => {
  it('has unique, prefixed node ids that resolve back to their section', () => {
    const ids = VISION_SECTIONS.map((s) => s.nodeId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of VISION_SECTIONS) {
      expect(s.nodeId).toBe(`vision-${s.id}`);
      expect(getVisionSectionByNodeId(s.nodeId)).toBe(s);
    }
    // Ids are written into the events table and must never change. Titles are copy and may.
    expect(VISION_SECTIONS.map((s) => s.id)).toEqual(['home', 's01', 's02', 's03', 's04', 's05', 's06', 's07', 's08', 's09']);
    const s03 = getVisionSectionByNodeId('vision-s03')!;
    expect(sectionLabel(s03)).toBe(`03 · ${s03.title}`);
    const home = getVisionSectionByNodeId('vision-home')!;
    expect(sectionLabel(home)).toBe(home.title);
    expect(getVisionSectionByNodeId('starling')).toBeUndefined();
  });
});

describe('section tracker', () => {
  it('sends layer_view on start and the initial focus once the section has settled', () => {
    const h = harness();
    h.tracker.start();
    expect(h.events).toEqual([{ name: 'layer_view', layerId: 'vision' }]);
    h.advance(SETTLE_MS - 1);
    expect(h.names()).toEqual(['layer_view']);
    h.advance(1);
    expect(h.events[1]).toEqual({ name: 'node_focus', layerId: 'vision', nodeId: 'vision-home', via: 'scroll' });
  });

  it('emits nothing before start, and starts on the section the observer already picked', () => {
    const h = harness();
    h.tracker.setActive('vision-s05');
    h.tracker.hide();
    h.tracker.show();
    h.advance(5_000);
    expect(h.events).toEqual([]);
    expect(h.tracker.current()).toBe('vision-s05');
    h.startSettled();
    expect(h.events[1]).toMatchObject({ name: 'node_focus', nodeId: 'vision-s05' });
  });

  it('starts only once', () => {
    const h = harness();
    h.startSettled();
    h.tracker.start();
    h.advance(5_000);
    expect(h.names()).toEqual(['layer_view', 'node_focus']);
  });

  it('measures dwell from activation to the moment the reader left, not from the settle', () => {
    const h = harness();
    h.tracker.start(); // home active at t0
    h.advance(4_200);
    h.tracker.setActive('vision-s01'); // left home after 4200
    expect(h.names()).toEqual(['layer_view', 'node_focus']); // home's blur waits for s01 to settle
    h.advance(SETTLE_MS);
    h.advance(100); // s01 active for 900 in all
    h.tracker.setActive('vision-s02');
    h.advance(SETTLE_MS);
    expect(h.events.slice(2)).toEqual([
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 4_200 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s01', via: 'scroll' },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-s01', dwellMs: 900 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s02', via: 'scroll' },
    ]);
    expectPaired(h.events, { allowOpen: true });
    expect(h.tracker.current()).toBe('vision-s02');
  });

  it('passing quickly through A → B → C → settle on D yields blur(A), focus(D) only', () => {
    const h = harness();
    h.startSettled();
    h.advance(2_200); // home open for 3000
    h.tracker.setActive('vision-s01');
    h.advance(200);
    h.tracker.setActive('vision-s02');
    h.advance(SETTLE_MS - 1);
    h.tracker.setActive('vision-s03');
    expect(h.tracker.current()).toBe('vision-s03'); // heartbeats see the pending section
    h.advance(SETTLE_MS);
    h.advance(1_200); // s03 active for 2000
    h.tracker.stop();
    expect(h.events.slice(2)).toEqual([
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 3_000 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s03', via: 'scroll' },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-s03', dwellMs: 2_000 },
    ]);
    expectPaired(h.events);
  });

  it('a pass-through before anything has settled emits nothing', () => {
    const h = harness();
    h.tracker.start();
    h.advance(300);
    h.tracker.setActive('vision-s01');
    h.advance(300);
    h.tracker.setActive('vision-s02');
    h.advance(300);
    expect(h.names()).toEqual(['layer_view']);
    h.advance(SETTLE_MS);
    expect(h.events.slice(1)).toEqual([{ name: 'node_focus', layerId: 'vision', nodeId: 'vision-s02', via: 'scroll' }]);
  });

  it('a quick A → B → A return continues A as one visit', () => {
    const h = harness();
    h.startSettled();
    h.advance(1_200); // 2000 on home
    h.tracker.setActive('vision-s01');
    h.advance(500);
    h.tracker.setActive('vision-home');
    h.advance(5_000);
    expect(h.names()).toEqual(['layer_view', 'node_focus']);
    expect(h.time.timerCount()).toBe(0);
    h.tracker.setActive('vision-s01');
    h.advance(SETTLE_MS);
    // One visit: 2000 + 500 away + 5000 back.
    expect(h.events.slice(2)).toEqual([
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 7_500 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s01', via: 'scroll' },
    ]);
  });

  it('ignores a repeat of the active section', () => {
    const h = harness();
    h.tracker.start();
    h.advance(SETTLE_MS - 100);
    h.tracker.setActive('vision-home'); // does not restart the settle clock
    h.advance(100);
    expect(h.names()).toEqual(['layer_view', 'node_focus']);
  });

  it("decides via when the section becomes active: 'nav' inside the window, 'scroll' after it", () => {
    const h = harness();
    h.startSettled();
    h.tracker.noteNav();
    h.advance(1_500); // exactly at the edge of the window: still nav
    h.tracker.setActive('vision-s06');
    h.advance(SETTLE_MS); // settles 2300 ms after the click, well outside the window
    h.tracker.noteNav();
    h.advance(1_501);
    h.tracker.setActive('vision-s08');
    h.advance(SETTLE_MS);
    const via = h.events.filter((e) => e.name === 'node_focus').map((e) => `${e.nodeId}:${e.via}`);
    expect(via).toEqual(['vision-home:scroll', 'vision-s06:nav', 'vision-s08:scroll']);
  });

  it('a nav link that smooth-scrolls past sections records only the destination', () => {
    const h = harness();
    h.startSettled();
    h.advance(1_000);
    h.tracker.noteNav();
    for (const id of ['vision-s01', 'vision-s02', 'vision-s03', 'vision-s04']) {
      h.advance(150);
      h.tracker.setActive(id);
    }
    h.advance(SETTLE_MS);
    expect(h.events.slice(2)).toEqual([
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: SETTLE_MS + 1_000 + 150 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s04', via: 'nav' },
    ]);
  });

  it('counts only visible time: hiding closes the section, showing reopens it on a fresh clock', () => {
    const h = harness();
    h.tracker.start();
    h.advance(5_000);
    h.tracker.hide();
    h.advance(3_600_000); // an hour in a background tab
    h.tracker.show();
    h.advance(2_000);
    h.tracker.setActive('vision-s01');
    h.advance(SETTLE_MS);
    const blurs = h.events.filter((e) => e.name === 'node_blur');
    expect(blurs).toEqual([
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 5_000 },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 2_000 },
    ]);
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur', 'node_focus', 'node_blur', 'node_focus']);
    expectPaired(h.events, { allowOpen: true });
  });

  it('hide while a section is pending emits nothing for it and ends the previous dwell where the reader left', () => {
    const h = harness();
    h.startSettled();
    h.advance(1_200); // 2000 on home
    h.tracker.setActive('vision-s04');
    h.advance(400);
    h.tracker.hide();
    expect(h.events.slice(2)).toEqual([{ name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 2_000 }]);
    expect(h.flushes()).toBe(1);
    expect(h.time.timerCount()).toBe(0);
    h.advance(60_000);
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur']);
    h.tracker.show(); // s04 starts over on a fresh clock
    h.advance(SETTLE_MS + 200);
    h.tracker.stop();
    expect(h.events.slice(3)).toEqual([
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s04', via: 'scroll' },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-s04', dwellMs: SETTLE_MS + 200 },
    ]);
    expectPaired(h.events);
  });

  it('hide or stop while the first section is still pending emits no focus or blur', () => {
    const a = harness();
    a.tracker.start();
    a.advance(300);
    a.tracker.hide();
    a.tracker.hide(); // pagehide after visibilitychange
    a.advance(5_000);
    expect(a.names()).toEqual(['layer_view']);

    const b = harness();
    b.tracker.start();
    b.advance(300);
    b.tracker.stop();
    b.advance(5_000);
    expect(b.names()).toEqual(['layer_view']);
    expect(b.time.timerCount()).toBe(0);
  });

  it('flushes when hidden, and does not blur twice on hidden followed by pagehide', () => {
    const h = harness();
    h.startSettled();
    h.advance(200);
    h.tracker.hide(); // visibilitychange → hidden
    h.tracker.hide(); // pagehide
    h.tracker.stop(); // unmount
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur']);
    expect(h.events[2].dwellMs).toBe(1_000);
    expect(h.flushes()).toBe(1);
  });

  it('does not double-focus on visible followed by pageshow', () => {
    const h = harness();
    h.startSettled();
    h.tracker.show();
    h.tracker.hide();
    h.tracker.show();
    h.advance(400);
    h.tracker.show(); // does not restart the settle clock either
    h.advance(400);
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur', 'node_focus']);
  });

  it('follows a section change made while hidden without opening it until visible', () => {
    const h = harness();
    h.startSettled();
    h.tracker.hide();
    h.tracker.setActive('vision-s04');
    h.advance(10_000);
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur']);
    h.tracker.show();
    h.advance(1_500);
    h.tracker.stop();
    expect(h.events.slice(3)).toEqual([
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s04', via: 'scroll' },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-s04', dwellMs: 1_500 },
    ]);
    expectPaired(h.events);
  });

  it('opens no section when started in a background tab', () => {
    const h = harness();
    h.tracker.start(false);
    h.advance(5_000);
    expect(h.names()).toEqual(['layer_view']);
    h.tracker.show();
    h.advance(SETTLE_MS);
    expect(h.names()).toEqual(['layer_view', 'node_focus']);
  });

  it('closes the open section on stop and is inert afterwards', () => {
    const h = harness();
    h.startSettled();
    h.advance(300);
    h.tracker.stop();
    h.tracker.stop();
    h.tracker.setActive('vision-s02');
    h.tracker.show();
    h.tracker.start();
    h.advance(5_000);
    expect(h.names()).toEqual(['layer_view', 'node_focus', 'node_blur']);
    expect(h.events[2].dwellMs).toBe(SETTLE_MS + 300);
    expectPaired(h.events);
  });

  it('a late timer does not lose a settled section: the next signal settles it first', () => {
    const h = harness();
    h.tracker.start();
    h.advance(3_000, { fire: false }); // throttled: the settle timer has not run
    expect(h.names()).toEqual(['layer_view']);
    h.tracker.setActive('vision-s01');
    h.advance(SETTLE_MS);
    expect(h.events.slice(1)).toEqual([
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-home', via: 'scroll' },
      { name: 'node_blur', layerId: 'vision', nodeId: 'vision-home', dwellMs: 3_000 },
      { name: 'node_focus', layerId: 'vision', nodeId: 'vision-s01', via: 'scroll' },
    ]);
  });

  it('a mount that is torn down before it starts sends nothing (StrictMode)', () => {
    const h = harness();
    h.tracker.stop();
    h.tracker.start();
    h.advance(5_000);
    expect(h.events).toEqual([]);
  });

  it('keeps focus and blur paired through an arbitrary mix of signals', () => {
    const h = harness();
    const ids = VISION_SECTIONS.map((s) => s.nodeId);
    h.tracker.start();
    for (let i = 0; i < 400; i++) {
      h.advance(137 * ((i % 9) + 1));
      const step = (i * 7) % 6;
      if (step === 0) h.tracker.hide();
      else if (step === 1) h.tracker.show();
      else if (step === 2) h.tracker.noteNav();
      else h.tracker.setActive(ids[(i * 3) % ids.length]);
    }
    h.tracker.stop();
    expectPaired(h.events);
    expect(h.events.filter((e) => e.name === 'layer_view')).toHaveLength(1);
    expect(h.events.filter((e) => e.name === 'node_focus').length).toBeGreaterThan(5);
    for (const e of h.events) if (e.name === 'node_blur') expect(e.dwellMs).toBeGreaterThanOrEqual(SETTLE_MS);
  });

  it('produces the wire shape /api/track and the admin read, through the real track()', () => {
    const sent: WireEvent[] = [];
    setTransport((events) => {
      sent.push(...events.map(toWire));
      return true;
    });
    const time = fakeTime(0);
    const tracker = createSectionTracker({
      layerId: VISION_LAYER_ID,
      initialNodeId: 'vision-home',
      emit: track,
      flush,
      now: time.now,
      setTimer: time.setTimer,
    });
    tracker.start();
    time.advance(42_000);
    tracker.setActive('vision-s03');
    time.advance(8_000);
    tracker.hide(); // flushes
    expect(pending()).toHaveLength(0);
    expect(sent.map(({ type, layerId, nodeId, props }) => ({ type, layerId, nodeId, props }))).toEqual([
      { type: 'layer_view', layerId: 'vision', nodeId: undefined, props: { layerId: 'vision' } },
      {
        type: 'node_focus',
        layerId: 'vision',
        nodeId: 'vision-home',
        props: { layerId: 'vision', nodeId: 'vision-home', via: 'scroll' },
      },
      {
        type: 'node_blur',
        layerId: 'vision',
        nodeId: 'vision-home',
        props: { layerId: 'vision', nodeId: 'vision-home', dwellMs: 42_000 },
      },
      {
        type: 'node_focus',
        layerId: 'vision',
        nodeId: 'vision-s03',
        props: { layerId: 'vision', nodeId: 'vision-s03', via: 'scroll' },
      },
      {
        type: 'node_blur',
        layerId: 'vision',
        nodeId: 'vision-s03',
        props: { layerId: 'vision', nodeId: 'vision-s03', dwellMs: 8_000 },
      },
    ]);
  });
});
