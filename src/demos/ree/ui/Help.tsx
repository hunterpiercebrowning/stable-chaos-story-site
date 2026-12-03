import { useEffect, useRef } from 'react';
import { UI } from '../content/ui';
import { useDemo } from '../state/store';
import { Glyph } from './icons';

/** The `?` overlay: the keyboard map. */
export function HelpOverlay() {
  const open = useDemo((s) => s.helpOpen);
  const setHelp = useDemo((s) => s.setHelp);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div className="ree-help-scrim" onClick={() => setHelp(false)}>
      <div
        className="ree-help"
        role="dialog"
        aria-label={UI.help.title}
        tabIndex={-1}
        ref={ref}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ree-drawer-head">
          <h2>{UI.help.title}</h2>
          <button type="button" className="ree-icon-btn" onClick={() => setHelp(false)} aria-label={UI.help.close}>
            <Glyph name="close" />
          </button>
        </header>
        <dl className="ree-keys">
          {UI.help.keys.map(([k, action]) => (
            <div key={k}>
              <dt>
                <kbd className="ree-mono">{k}</kbd>
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

/** One transient message at a time, e.g. a roadmap cassette refused by the bay. */
export function ToastHost() {
  const toast = useDemo((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => useDemo.setState({ toast: null }), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);
  if (!toast) return null;
  return (
    <div key={toast.key} className="ree-toast" role="status">
      {toast.text}
    </div>
  );
}
