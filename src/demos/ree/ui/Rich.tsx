import { Fragment, type ReactNode } from 'react';
import { hasFact } from '../content/facts';
import { GLOSSARY } from '../content/glossary';
import type { FactId } from '../content/types';

/**
 * Renders a content string with two kinds of markup the content itself
 * implies: fact citations such as "(F19, F20)" become footnote markers that
 * open the sources drawer, and a glossary term's first use on the panel gets
 * a dotted underline with its hover definition.
 *
 * `seen` is shared by every <Rich> on one panel, so only the first use of a
 * term is marked; render order is stable, so the same one is marked each time.
 */

const CITATION = /\s?\(((?:F\d{1,2})(?:,\s*F\d{1,2})*)\)/g;
const TERMS = Object.keys(GLOSSARY).sort((a, b) => b.length - a.length);
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const TERM_RE = new RegExp(`\\b(${TERMS.map(escape).join('|')})(s)?\\b`, 'gi');

export function FactMarker({ id, onOpen }: { id: FactId; onOpen: (id: FactId) => void }) {
  return (
    <button type="button" className="ree-fn" onClick={() => onOpen(id)} aria-label={id}>
      {id}
    </button>
  );
}

export function Term({ term, children }: { term: string; children: ReactNode }) {
  const def = GLOSSARY[term.toLowerCase()];
  return (
    <span className="ree-term" tabIndex={0} data-def={def} aria-label={`${String(children)}: ${def}`}>
      {children}
    </span>
  );
}

function withTerms(text: string, seen: Set<string>, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  const re = new RegExp(TERM_RE);
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const term = m[1].toLowerCase();
    if (seen.has(term)) continue;
    seen.add(term);
    if (m.index > last) out.push(text.slice(last, m.index));
    out.push(
      <Term key={`${keyBase}-${m.index}`} term={term}>
        {m[0]}
      </Term>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Rich({ text, seen, onFact }: { text: string; seen: Set<string>; onFact: (id: FactId) => void }) {
  const parts: ReactNode[] = [];
  let last = 0;
  const re = new RegExp(CITATION);
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (m.index > last) parts.push(...withTerms(text.slice(last, m.index), seen, `t${last}`));
    const ids = m[1].split(/,\s*/).filter(hasFact);
    parts.push(
      <sup key={`c${m.index}`} className="ree-fn-group">
        {ids.map((id, i) => (
          <Fragment key={id}>
            {i > 0 ? ' ' : null}
            <FactMarker id={id} onOpen={onFact} />
          </Fragment>
        ))}
      </sup>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(...withTerms(text.slice(last), seen, `t${last}`));
  return <>{parts}</>;
}
