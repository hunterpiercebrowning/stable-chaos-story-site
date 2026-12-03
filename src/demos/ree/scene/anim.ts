/** Shared easing and interpolation. Everything eases on the same cubic curve (spec section 12). */

export const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function cubicInOut(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * The exploded view's ease: cubic up to a 4% overshoot at 70% of the time,
 * then settling back to 1. The only thing in the demo allowed to bounce.
 */
export function overshoot(t: number): number {
  const x = clamp01(t);
  if (x < 0.7) return 1.04 * cubicInOut(x / 0.7);
  return lerp(1.04, 1, cubicInOut((x - 0.7) / 0.3));
}

/** Progress 0..1 of `t` within the window [start, start + duration]. */
export const windowed = (t: number, start: number, duration: number) => clamp01((t - start) / duration);

/** Moves `current` toward `target` at `rate` units per second. */
export function approach(current: number, target: number, rate: number, dt: number): number {
  const step = rate * dt;
  if (Math.abs(target - current) <= step) return target;
  return current + Math.sign(target - current) * step;
}
