import { useEffect, useState } from 'react';
import { flush, setContextGetter, track } from '../lib/track';
import { createSectionTracker } from './sectionTracker';
import { VISION_LAYER_ID, VISION_SECTIONS } from './sections';

const NODE_ID_BY_DOM_ID = new Map(VISION_SECTIONS.map((s) => [s.id, s.nodeId]));

/**
 * The section currently being read, by DOM id (`home`, `s01`…). Measures every
 * element whose id is in `VISION_SECTIONS`, so the page only has to render
 * `<header id="home">` / `<section id="s01">` and call this once. The page
 * uses the result for nav highlighting.
 *
 * It also owns the page's tracking (build-plans/08 §3.3): the page is the
 * `vision` layer and each section a node, reported with the deck's
 * `layer_view` / `node_focus` / `node_blur` events. The rules live in
 * `sectionTracker.ts`; this hook only wires the DOM to it. The highlight
 * follows the scroll immediately; the events wait for the reader to settle
 * on a section, so sections scrolled past are not counted.
 */
export function useActiveSection(): string {
  const [active, setActive] = useState<string>(VISION_SECTIONS[0].id);

  useEffect(() => {
    const tracker = createSectionTracker({
      layerId: VISION_LAYER_ID,
      initialNodeId: VISION_SECTIONS[0].nodeId,
      emit: track,
      flush,
      setTimer: (fn, ms) => {
        const id = window.setTimeout(fn, ms);
        return () => window.clearTimeout(id);
      },
    });
    setContextGetter(() => ({ layerId: VISION_LAYER_ID, nodeId: tracker.current() }));

    // Tracking starts with the first measurement rather than on mount, so a
    // page opened at `#s05` reports that section first instead of the
    // overview. It also keeps StrictMode's mount → unmount → mount in dev from
    // sending anything for the discarded first mount: its frame is cancelled
    // before it can run.
    const begin = () => tracker.start(document.visibilityState !== 'hidden');

    // The active section is the last one whose top has passed 30% down the
    // viewport; at the very bottom of the document it is the last section,
    // which is too short to ever reach that line. Measured on scroll rather
    // than with an IntersectionObserver, which could never report the last
    // section and stuck to the wrong neighbour after a small reverse scroll.
    const measure = () => {
      frame = undefined;
      let next = VISION_SECTIONS[0].id;
      let found = false;
      const line = window.innerHeight * 0.3;
      for (const s of VISION_SECTIONS) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        found = true;
        if (el.getBoundingClientRect().top <= line) next = s.id;
      }
      if (!found) return;
      const doc = document.documentElement;
      if (doc.scrollHeight > window.innerHeight && window.scrollY + window.innerHeight >= doc.scrollHeight - 2) {
        next = VISION_SECTIONS[VISION_SECTIONS.length - 1].id;
      }
      setActive(next);
      const nodeId = NODE_ID_BY_DOM_ID.get(next);
      if (nodeId) tracker.setActive(nodeId);
      begin();
    };
    let frame: number | undefined;
    const schedule = () => {
      if (frame === undefined) frame = window.requestAnimationFrame(measure);
    };
    // The page is a lazy chunk, so the browser resolved the URL hash before the
    // target existed. Go there now, or a reload mid-read lands at the top.
    const hashTarget = NODE_ID_BY_DOM_ID.has(window.location.hash.slice(1))
      ? document.getElementById(window.location.hash.slice(1))
      : null;
    hashTarget?.scrollIntoView({ behavior: 'instant' });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);

    // `via: 'nav'` when the section change follows a hash link. `hashchange`
    // misses a click on the link for the hash already in the URL, so listen
    // for the click as well.
    const onHashChange = () => tracker.noteNav();
    const onClick = (e: MouseEvent) => {
      if (e.target instanceof Element && e.target.closest('a[href^="#"]')) tracker.noteNav();
    };
    // Registered after track.ts's own flush listeners (it runs on import), so
    // `hide()` flushes for itself once the closing `node_blur` is queued.
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') tracker.hide();
      else tracker.show();
    };
    const onPageHide = () => tracker.hide();
    // A page restored from the back/forward cache gets `pageshow`, not always a `visibilitychange`.
    const onPageShow = () => {
      if (document.visibilityState !== 'hidden') tracker.show();
    };

    window.addEventListener('hashchange', onHashChange);
    document.addEventListener('click', onClick);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);

    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', onHashChange);
      document.removeEventListener('click', onClick);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      tracker.stop();
      setContextGetter(() => ({}));
    };
  }, []);

  return active;
}
