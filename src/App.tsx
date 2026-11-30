import { lazy, Suspense, useState } from 'react';
import { AppProvider, useApp } from '@/context/GlobalStateContext';
import { useCanonicalQuerySync } from '@/data/queries';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { LoadingState } from '@/components/ui';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { IntegrationsProvider } from '@/integrations/IntegrationsContext';

/* §PHASE A3-2b (2026-11-29) — the sign-in entry is lazy-loaded DIRECTLY. It used to
   arrive through `HomeShell`, a shell that also mounted the marketing homepage; with
   the shop-front gone there is nothing else for that shell to mount. */
const Login = lazy(() =>
  import('@/components/auth/Login').then((m) => ({ default: m.Login })),
);
const BrandShell = lazy(() => import('@/components/layout/BrandShell'));
const AdminShell = lazy(() => import('@/components/layout/AdminShell'));
/* §NEW CONSOLE (AI Studio Phases 1–3, ported 2026-11-25) — the redesigned console
   lives in `src/next/` and is mounted BEHIND AN EXPLICIT SWITCH, never as the
   default. Only the brand screens, the shared work workspace and the Ads Manager
   exist there so far; making it the default would replace working screens with
   Phase 4–6 placeholders, which is not an acceptable trade. Reachable at
   `?console=next`, with `?preview=1` for the offline pure-View harness.
   The default flips to `next` only when every surface in `src/next/navConfig.ts`
   is marked `implemented: true`. */
const NextShell = lazy(() =>
  import('@/next/shell/NextShell').then((m) => ({ default: m.NextShell })),
);
const PreviewHarness = lazy(() =>
  import('@/next/__preview__/PreviewHarness').then((m) => ({ default: m.PreviewHarness })),
);
/* §P9 (programme decision 4) — `const CarrierShell = lazy(() => import('@/components/layout/CarrierShell'))`
   is REMOVED with the carrier environment: there is no carrier login and no
   carrier shell. The two remaining product branches below are exhaustive. */

const FALLBACK = (
  <div className="flex items-center justify-center min-h-screen bg-surface">
    {/* §Wave 3 Part 5 — the app root's loading state is the canonical owner too. */}
    <LoadingState className="w-full max-w-md" rows={3} label="Loading Mercenta…" />
  </div>
);

type ConsoleMode = 'legacy' | 'next' | 'preview';

/**
 * Reads the console mode from the URL, so a specific console can be linked.
 *
 * §OWNER DECISION 2026-11-27 — THE NEW CONSOLE IS THE DEFAULT.
 * "i should be able to run npm run dev and see the new UI from the homepage."
 *
 * `?console=legacy` keeps the old application reachable; `?preview=1` keeps the
 * offline harness reachable. Everything else opens the new console.
 *
 * The PUBLIC pages are the one exception, handled in `AppContent` below: an
 * anonymous visitor must still see the marketing homepage (now Design E), not a
 * staff workspace — a visitor has no session, so the console would show them
 * `core_brand` with nothing in it.
 *
 * §PHASE A3-2b (2026-11-29) — REPOINTED: the one exception is now the SIGN-IN ENTRY.
 * This store serves no marketing homepage, so an anonymous visitor lands on the
 * sign-in screen (D1) rather than a public page, and the console guard is the same.
 */
function readConsoleMode(): ConsoleMode {
  if (typeof window === 'undefined') return 'next';
  const query = new URLSearchParams(window.location.search);
  if (query.get('preview') === '1') return 'preview';
  if (query.get('console') === 'legacy') return 'legacy';
  return 'next';
}

/** True when the address asked for the console EXPLICITLY (`?console=next`). */
function consoleWasRequested(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('console') === 'next';
}

function AppContent() {
  const { environment } = useApp();
  /**
   * §CANONICAL CHANGE PROPAGATION — the ONE subscriber that keeps every React
   * Query read of canonical state in step with the domain, so projections built
   * on it (the logistics list and inspector, dashboards, queues, ledgers)
   * reflect a domain change without a reload. Mounted here because the
   * QueryClientProvider wraps the whole application (`main.tsx`).
   */
  useCanonicalQuerySync();
  const [consoleMode, setConsoleMode] = useState<ConsoleMode>(readConsoleMode);
  /**
   * §OWNER DECISION 2026-11-27 — a session sees the new console by DEFAULT, while an
   * anonymous visitor lands on the sign-in entry. `?console=next` is how an explicit
   * link gets past that guard (the console smoke tests use it, and a developer uses it
   * to open the console with no session).
   *
   * §PHASE A3-2b (2026-11-29) — the "Open new console" ENTRY BUTTON is removed. It
   * existed so a visitor on the marketing homepage could reach the console, and there
   * is no marketing homepage here any more. `consoleWasRequested` is read once from the
   * address and never changes now, so it is a constant rather than state.
   */
  const consoleRequested = consoleWasRequested();
  const isEntry = environment === 'login';
  const showConsole = consoleMode === 'next' && (!isEntry || consoleRequested);

  if (consoleMode === 'preview') {
    return (
      <>
        <RouteMetadata />
        <Suspense fallback={FALLBACK}>
          <PreviewHarness onExit={() => setConsoleMode('legacy')} />
        </Suspense>
      </>
    );
  }

  if (showConsole) {
    return (
      <>
        <RouteMetadata />
        {/* The legacy shells each mount their own IntegrationsProvider; the new
            shell does not, so it is mounted here exactly once. */}
        <IntegrationsProvider>
          <Suspense fallback={FALLBACK}>
            <NextShell
              onOpenLegacy={() => setConsoleMode('legacy')}
              onOpenPreview={() => setConsoleMode('preview')}
            />
          </Suspense>
        </IntegrationsProvider>
      </>
    );
  }

  return (
    <>
      {/* §SEO FOUNDATION — the ONE writer of the document's route metadata. */}
      <RouteMetadata />
      {/* §PHASE A3-2b (2026-11-29) — `Environment` is exactly login | brand | admin
          now, and this branch is exhaustive: the sign-in entry is the platform's
          front door, and the two authenticated environments sit behind it. No branch
          is kept for a removed environment, and the old "Open new console" entry
          button is gone with the marketing homepage it was reached from. */}
      {environment === 'login' ? (
        <Suspense fallback={FALLBACK}><Login /></Suspense>
      ) : environment === 'brand' ? (
        <Suspense fallback={FALLBACK}><BrandShell /></Suspense>
      ) : (
        <Suspense fallback={FALLBACK}><AdminShell /></Suspense>
      )}
    </>
  );
}

function App() {
  return (
    <ErrorBoundary sectionLabel="App root">
      <AppProvider><AppContent /></AppProvider>
    </ErrorBoundary>
  );
}

export default App;