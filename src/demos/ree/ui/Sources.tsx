import { useEffect, useRef } from 'react';
import { FACTS } from '../content/facts';
import { UI } from '../content/ui';
import { useDemo } from '../state/store';
import { Glyph } from './icons';

/**
 * The sources drawer: fact ID, the locked sentence, and the source link
 * (always a new tab). From a footnote it lists the facts cited on the
 * current panel; from the top bar, all 22.
 */
export function SourcesDrawer() {
  const { open, factIds, highlight } = useDemo((s) => s.sourcesDrawer);
  const openSources = useDemo((s) => s.openSources);
  const close = useDemo((s) => s.closeSources);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    ref.current?.focus();
    if (highlight) ref.current?.querySelector(`[data-fact="${highlight}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [open, highlight]);

  if (!open) return null;
  const facts = factIds ? FACTS.filter((f) => factIds.includes(f.id)) : FACTS;

  return (
    <div className="ree-drawer ree-sources" role="dialog" aria-label={UI.sourcesDrawer.title} tabIndex={-1} ref={ref}>
      <header className="ree-drawer-head">
        <h2>{factIds ? UI.sourcesDrawer.panelTitle : UI.sourcesDrawer.allTitle}</h2>
        <button type="button" className="ree-icon-btn" onClick={close} aria-label={UI.sourcesDrawer.close}>
          <Glyph name="close" />
        </button>
      </header>
      <p className="ree-note">{UI.sourcesDrawer.note}</p>
      <ol className="ree-facts">
        {facts.map((f) => (
          <li key={f.id} data-fact={f.id} data-highlight={f.id === highlight ? 'true' : undefined}>
            <span className="ree-mono ree-fact-id">{f.id}</span>
            <p>{f.statement}</p>
            <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`${f.sourceName}: ${UI.sourcesDrawer.open}`}>
              {f.sourceName}
            </a>
          </li>
        ))}
      </ol>
      {factIds ? (
        <button type="button" className="ree-btn" onClick={() => openSources(null)}>
          {UI.sourcesDrawer.showAll}
        </button>
      ) : null}
    </div>
  );
}
