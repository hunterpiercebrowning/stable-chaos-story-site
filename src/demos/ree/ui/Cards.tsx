import type { AdvantageCard, FactId, ModuleSpec } from '../content/types';
import { UI } from '../content/ui';
import { AxisIcon } from './icons';
import { FactMarker, Rich } from './Rich';

/**
 * Advantage cards and the comparison strip. The badge follows the strength:
 * solid for demonstrated (always with its fact marker), outlined for design
 * intent, dashed in the trade-off colour for an open question.
 */
export function Card({ card, seen, onFact }: { card: AdvantageCard; seen: Set<string>; onFact: (id: FactId) => void }) {
  return (
    <li className="ree-card" data-axis={card.axis} data-strength={card.strength}>
      <div className="ree-card-head">
        <span className="ree-card-axis">
          <AxisIcon axis={card.axis} />
          {UI.axis[card.axis]}
        </span>
        <span className="ree-badge" data-strength={card.strength}>
          {UI.strength[card.strength]}
        </span>
      </div>
      <p className="ree-card-claim">
        <Rich text={card.claim} seen={seen} onFact={onFact} />
        {card.factId ? (
          <sup className="ree-fn-group">
            <FactMarker id={card.factId} onOpen={onFact} />
          </sup>
        ) : null}
      </p>
    </li>
  );
}

/** Two bars on a shared qualitative scale: no numbers, no ticks. */
export function ComparisonStrip({ module }: { module: ModuleSpec }) {
  const { comparison } = module;
  return (
    <figure className="ree-compare" aria-label={`${comparison.label}: ${UI.panel.comparison.scale}`}>
      <figcaption className="ree-compare-head">
        <span>{comparison.label}</span>
        <span className="ree-compare-scale">{UI.panel.comparison.scale}</span>
      </figcaption>
      <div className="ree-compare-row">
        <span className="ree-compare-label">{UI.panel.comparison.conventional}</span>
        <span className="ree-compare-track">
          <span className="ree-compare-bar" data-row="conventional" style={{ width: `${comparison.conventional * 100}%` }} />
        </span>
      </div>
      <div className="ree-compare-row">
        <span className="ree-compare-label">{UI.panel.comparison.module}</span>
        <span className="ree-compare-track">
          <span className="ree-compare-bar" data-row="module" style={{ width: `${comparison.module * 100}%` }} />
        </span>
      </div>
    </figure>
  );
}
