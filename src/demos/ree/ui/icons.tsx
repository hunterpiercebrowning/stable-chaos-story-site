import type { Axis } from '../content/types';

/** Axis glyphs for the advantage cards: drawn inline, no icon font. */
const AXIS_PATH: Record<Axis, string> = {
  cleaner: 'M8 2C8 2 3.5 7.2 3.5 10a4.5 4.5 0 0 0 9 0C12.5 7.2 8 2 8 2Z',
  faster: 'M2.5 3.5 7 8l-4.5 4.5M8.5 3.5 13 8l-4.5 4.5',
  cheaper: 'M8 2.5v11M4 9.5l4 4 4-4',
  better: 'M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4L2.2 6.5l4-.6Z',
};

export function AxisIcon({ axis }: { axis: Axis }) {
  const filled = axis === 'cleaner' || axis === 'better';
  return (
    <svg className="ree-axis-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d={AXIS_PATH[axis]}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={filled ? 0 : 1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Glyph({ name }: { name: 'close' | 'play' | 'pause' | 'step' | 'reset' | 'sources' | 'help' | 'cassette' | 'back' | 'sun' | 'moon' }) {
  const paths: Record<typeof name, string> = {
    close: 'M4 4l8 8M12 4l-8 8',
    play: 'M5 3.5v9l7-4.5Z',
    pause: 'M5 3.5v9M11 3.5v9',
    step: 'M4 3.5v9l6-4.5ZM12 3.5v9',
    reset: 'M3.5 8a4.5 4.5 0 1 0 1.4-3.3M3.5 2.8v2.4h2.4',
    sources: 'M4 2.5h6l2.5 2.5v8.5h-8.5ZM6 7h4.5M6 9.5h4.5',
    help: 'M6 6a2 2 0 1 1 2.8 1.8c-.5.3-.8.7-.8 1.2v.5M8 11.8v.2',
    cassette: 'M3 3.5h10v9H3ZM5.5 6h5v4h-5Z',
    back: 'M9.5 3.5 5 8l4.5 4.5',
    sun: 'M8 5.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1',
    moon: 'M12.5 9.8A5 5 0 0 1 6.2 3.5a5 5 0 1 0 6.3 6.3Z',
  };
  const filled = name === 'play';
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d={paths[name]}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Status lamp shapes: status is never colour alone. */
export function LampShape({ state }: { state: 'running' | 'idle' | 'attention' }) {
  return (
    <svg className="ree-lamp" data-state={state} viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
      {state === 'running' ? <circle cx="5" cy="5" r="4" fill="currentColor" /> : null}
      {state === 'idle' ? <circle cx="5" cy="5" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.4" /> : null}
      {state === 'attention' ? <path d="M5 1 9.2 9H.8Z" fill="currentColor" /> : null}
    </svg>
  );
}
