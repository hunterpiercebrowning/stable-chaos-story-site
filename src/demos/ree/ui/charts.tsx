import { STAGES } from '../content/stages';
import { UI } from '../content/ui';

/**
 * Small hand-rolled SVG charts. Both are qualitative on purpose: shapes with
 * no numeric axes, so neither makes a claim the spec does not supply.
 */

/** M06: the gradient profile for the chosen reagent and cut count; the drawn part follows the run. */
export function GradientChart({ reagent, cuts, progress }: { reagent: string; cuts: number; progress: number | null }) {
  const w = 300;
  const h = 84;
  const pad = 8;
  const pts: [number, number][] = [];
  const n = Math.max(1, cuts);
  if (reagent === 'linear-citrate') {
    pts.push([0, 1], [1, 0]);
  } else {
    for (let i = 0; i < n; i++) {
      const y = 1 - (i + 1) / n;
      pts.push([i / n, i === 0 ? 1 : 1 - i / n], [i / n, y], [(i + 1) / n, y]);
    }
  }
  const toXY = ([x, y]: [number, number]) => `${pad + x * (w - 2 * pad)},${pad + y * (h - 2 * pad)}`;
  const d = `M${pts.map(toXY).join(' L')}`;
  const cutXs = Array.from({ length: n }, (_, i) => pad + ((i + 1) / n) * (w - 2 * pad));
  const clip = progress === null ? w : pad + progress * (w - 2 * pad);
  return (
    <figure className="ree-chart">
      <figcaption className="ree-chart-title">{UI.panel.gradientChart}</figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={UI.panel.gradientChart}>
        <defs>
          <clipPath id="ree-gradient-clip">
            <rect x="0" y="0" width={clip} height={h} />
          </clipPath>
        </defs>
        <line className="ree-chart-axis" x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} />
        {cutXs.map((x, i) => (
          <line key={i} className="ree-chart-cut" x1={x} y1={pad} x2={x} y2={h - pad} />
        ))}
        <path className="ree-chart-ghost" d={d} />
        <path className="ree-chart-line" d={d} clipPath="url(#ree-gradient-clip)" />
      </svg>
    </figure>
  );
}

/** M08: capacity fade, shape set by regeneration aggressiveness, one point per completed cycle. */
export function FadeCurve({ aggressiveness, cycles }: { aggressiveness: number; cycles: number }) {
  const w = 300;
  const h = 84;
  const pad = 8;
  // Steeper fade with harsher regeneration: a qualitative shape only.
  const k = 0.6 + (aggressiveness / 100) * 1.8;
  const y = (x: number) => 1 - 0.6 * (1 - Math.exp(-k * x));
  const samples = Array.from({ length: 41 }, (_, i) => i / 40);
  const d = `M${samples.map((x) => `${pad + x * (w - 2 * pad)},${pad + (1 - y(x)) * (h - 2 * pad)}`).join(' L')}`;
  const shown = Math.min(cycles, 12);
  const points = Array.from({ length: shown }, (_, i) => (i + 1) / 13);
  return (
    <figure className="ree-chart">
      <figcaption className="ree-chart-title">
        {UI.panel.regenCurve}
        <span className="ree-compare-scale">{UI.panel.comparison.scale}</span>
      </figcaption>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={UI.panel.regenCurve}>
        <line className="ree-chart-axis" x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} />
        <line className="ree-chart-axis" x1={pad} y1={pad} x2={pad} y2={h - pad} />
        <path className="ree-chart-line" d={d} />
        {points.map((x, i) => (
          <circle key={i} className="ree-chart-point" cx={pad + x * (w - 2 * pad)} cy={pad + (1 - y(x)) * (h - 2 * pad)} r="3" />
        ))}
      </svg>
    </figure>
  );
}

/** M10: the recipe graph, the stage sequence with the active stage lit. */
export function RecipeGraph({ activeIndex, skipped }: { activeIndex: number | null; skipped: string[] }) {
  return (
    <ol className="ree-recipe" aria-label={UI.panel.openRecipe}>
      {STAGES.map((s, i) => (
        <li
          key={s.id}
          className="ree-recipe-step"
          data-active={activeIndex === i ? 'true' : undefined}
          data-skipped={skipped.includes(s.id) ? 'true' : undefined}
        >
          <span className="ree-mono">{s.moduleId}</span>
          <span>{s.label}</span>
        </li>
      ))}
    </ol>
  );
}
