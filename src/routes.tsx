import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AdminGuard } from './admin/AdminGuard';
import { LoginPage } from './admin/LoginPage';
import { GatePage } from './pages/GatePage';

/**
 * Chunking is part of the access model (see functions/_middleware.ts):
 *
 * - The entry chunk carries only what an unauthenticated visitor may see:
 *   both route tables below, the gate page and the admin login form. It is
 *   public, so nothing in this file may import statically from `src/vision`,
 *   `src/data`, `src/shell`, `src/layers`, `src/demos` or `content/`.
 * - The Vision & Strategy page, the deck (shell, layers, content JSON,
 *   three.js), the demos and the admin pages (which read the content and the
 *   vision section catalogue to name nodes) are lazy chunks that Vite emits
 *   under `assets/private/`; the gate serves those only with an investor
 *   session or an admin cookie.
 */
const VisionPage = lazy(() => import('./vision/VisionPage').then((m) => ({ default: m.VisionPage })));
const AppShell = lazy(() => import('./shell/AppShell').then((m) => ({ default: m.AppShell })));
const AdminApp = lazy(() => import('./admin/AdminApp'));
const ReeDemo = lazy(() => import('./demos/ree/ReeDemo').then((m) => ({ default: m.ReeDemo })));

/**
 * The root surface: the gate, the admin, and the Vision & Strategy page at
 * `/`. Anything unknown falls back to the page, which includes the deck's old
 * root-level deep links (`/who/starling`); their `/deck/...` equivalents work.
 * Redirecting them would mean importing the deck's content here.
 */
export function RootRoutes() {
  return (
    <Routes>
      <Route path="/gate" element={<GatePage />} />
      <Route
        path="/admin"
        element={
          <div className="admin">
            <LoginPage />
          </div>
        }
      />
      <Route
        path="/admin/*"
        element={
          <AdminGuard>
            <Suspense fallback={null}>
              <AdminApp />
            </Suspense>
          </AdminGuard>
        }
      />
      <Route
        path="/"
        element={
          <Suspense fallback={null}>
            <VisionPage />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

/**
 * The deck, rendered under the `/deck` basename (see App.tsx), so every path here and every
 * `layer.path` in `content/layers.json` is relative to it. Every layer and
 * node has a URL; the static demo segment outranks the `:layerId` pattern and
 * anything unknown falls back to the welcome state.
 */
export function DeckRoutes() {
  const shell = (
    <Suspense fallback={null}>
      <AppShell />
    </Suspense>
  );
  return (
    <Routes>
      <Route
        path="/demo/ree-bioseparation"
        element={
          <Suspense fallback={null}>
            <ReeDemo />
          </Suspense>
        }
      />
      <Route path="/" element={shell} />
      <Route path="/:layerId" element={shell} />
      <Route path="/:layerId/:nodeId" element={shell} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
