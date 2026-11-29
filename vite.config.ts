import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  /**
   * §unique-dev-port-per-project (global rule) — THIS STORE OWNS PORT 5184.
   *
   * §PHASE A2 (2026-11-29) — WHY THIS NUMBER IS NOT 5182. This repository
   * (`mercenta-frontend-v1`, the platform that serves `app.mercenta.co.uk`) was
   * completed by copying the `BitFlexFinTech/Mercenta` store into it. That store
   * OWNS port 5182. Two projects must never hold one port: the second server to
   * start would silently slide to another port, so the address you typed could
   * show ANOTHER project's page — and here the two projects are the shop-front
   * and the platform, so the wrong page would look plausibly right. 5184 is the
   * next free port in `~/.cline/DEV_PORTS.md`, and this store is registered there
   * with it. Anything that must reach this dev server (playwright.config.ts,
   * scripts/runtime-sweep.mjs, scripts/visual-acceptance.mjs, scripts/dev-stop.sh)
   * is updated to match in the same change — a port is only pinned if every
   * consumer agrees, and `scripts/validate-dev-port-guard.mjs` asserts it.
   */
  server: { port: 5184, strictPort: true },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rollupOptions: {
      output: {
        /**
         * §Phase 8-zeroerror + §P3 (2026-09-23) — ONE VENDOR CHUNK, deliberately.
         *
         * History: the dependencies were split per family (`vendor-react`,
         * `vendor-other`, `vendor-supabase`, …). Two production-only mount crashes
         * came out of that split, both invisible to typecheck/build/tests because
         * dev mode is unbundled:
         *   1. Phase 8 — a second scheduler registry (`unstable_scheduleCallback`
         *      undefined), fixed by moving React-internal embedders into
         *      `vendor-react`;
         *   2. §P3 — the same class again: `vendor-react` (recharts) and
         *      `vendor-other` imported EACH OTHER, so recharts' evaluation ran
         *      before lodash/reselect had initialised ⇒
         *      `TypeError: createSelector is not a function`, then
         *      `ReferenceError: Cannot access 'gO' before initialization`, with
         *      `#root` EMPTY on the deployed bundle.
         * The cycle is inherent to splitting a cyclic graph, so the fix removes the
         * possibility rather than relocating it: ALL of `node_modules` now lands in
         * a single `vendor` chunk (one instance of React, scheduler and every
         * helper; a cycle cannot span one module). App code still splits normally.
         *
         * Verified by BOOTING the built bundle, not by inspection: `npm run build`
         * then `node test-results/dist-boot-check.mjs <url>` against a served
         * `dist` (a generated artefact). `scripts/validate-production-boot.mjs`
         * keeps this verified every session.
         */
        manualChunks(id) {
          if (id.includes('node_modules')) return 'vendor';
        },
      },
    },
  },
});
