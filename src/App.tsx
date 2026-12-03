import { BrowserRouter } from 'react-router';
import { DeckRoutes, RootRoutes } from './routes';
import './styles/tokens.css';
import './styles/base.css';
import './styles/motion.css';

/** Where the deck is mounted: the deck router's basename. */
const DECK_BASENAME = '/deck';

/** `/deck` and `/deck/...`, but not `/decking`. */
function isDeckPath(pathname: string): boolean {
  return pathname === DECK_BASENAME || pathname.startsWith(`${DECK_BASENAME}/`);
}

/**
 * Two surfaces, one entry (build-plans/08 §3.1). `/deck` and everything under
 * it is the layered deck, mounted with a router basename so its own URLs
 * (`/who`, `/who/starling`, `/demo/...`) are unchanged from its point of view.
 * Every other path is the root surface: the gate, the admin and the Vision &
 * Strategy page at `/`. The choice is made once per page load; nothing links
 * between the two, so crossing over is a full navigation.
 */
export function App() {
  if (isDeckPath(window.location.pathname)) {
    return (
      <BrowserRouter basename={DECK_BASENAME}>
        <DeckRoutes />
      </BrowserRouter>
    );
  }
  return (
    <BrowserRouter>
      <RootRoutes />
    </BrowserRouter>
  );
}
