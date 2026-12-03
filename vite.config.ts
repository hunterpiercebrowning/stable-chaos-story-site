import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Chunks that must never be served to an unauthenticated visitor: anything
 * that bundles the content JSON, the data layer that imports it, the layer /
 * shell / admin UI built on it, the interactive demos, the Vision & Strategy page
 * (`src/vision`, whose copy lives in its TSX), or three.js. Vite emits them under
 * `assets/private/`, and `functions/_middleware.ts` gates that directory behind
 * an investor session or an admin cookie. Everything else (`assets/*`) is the
 * public entry: router, gate page, admin login form. CSS is always emitted publicly, so
 * no copy may live in a stylesheet.
 */
const PRIVATE_MODULE = /[\\/](content[\\/][^\\/]+\.json|src[\\/](data|layers|shell|admin|demos|vision)[\\/]|node_modules[\\/]three[\\/])/
const isPrivateChunk = (moduleIds: readonly string[]) =>
  moduleIds.some((id) => PRIVATE_MODULE.test(id) && !/[\\/]src[\\/]admin[\\/](api|AdminGuard|LoginPage|admin\.css)/.test(id))

// Dev proxies /api and /i to `npm run dev:api` (wrangler pages dev on :8788). `changeOrigin` stays off so the
// Functions see `Host: localhost:5173` and build redirects / invitation URLs / cookies for the Vite origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://127.0.0.1:8788', changeOrigin: false },
      '/i': { target: 'http://127.0.0.1:8788', changeOrigin: false },
    },
  },
  build: {
    outDir: 'dist',
    // No maps in production. The private chunks' maps are gated with them, but the public entry's
    // map is not, so `assets/index-*.js.map` would hand anyone the gate and admin-login source.
    // `vite build` is the only consumer of this flag; dev keeps its own esbuild maps either way.
    sourcemap: false,
    // The only chunk above 500 kB is three.js on its own (~507 kB minified, ~128 kB gzip),
    // lazy-loaded behind the shell for the attractor. Nothing else comes close.
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        chunkFileNames: (chunk) =>
          isPrivateChunk(chunk.moduleIds) ? 'assets/private/[name]-[hash].js' : 'assets/[name]-[hash].js',
      },
    },
  },
})
