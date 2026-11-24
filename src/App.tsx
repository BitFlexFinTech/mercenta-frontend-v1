import { lazy, Suspense, useState } from 'react';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { LoadingState } from '@/components/ui';
import { AppProvider, useApp } from '@/context/GlobalStateContext';
import { useCanonicalQuerySync } from '@/data/queries';
import { IntegrationsProvider } from '@/integrations/IntegrationsContext';
import { PreviewHarness } from '@/next/__preview__/PreviewHarness';
import { NextShell } from '@/next/shell/NextShell';

const HomeShell = lazy(() => import('@/components/layout/HomeShell'));
const BrandShell = lazy(() => import('@/components/layout/BrandShell'));
const AdminShell = lazy(() => import('@/components/layout/AdminShell'));

const FALLBACK = (
  <div className="flex items-center justify-center min-h-screen bg-surface">
    <LoadingState className="w-full max-w-md" rows={3} label="Loading Mercenta…" />
  </div>
);

type ConsoleMode = 'next' | 'preview' | 'legacy';

function AppContent() {
  const { environment } = useApp();
  useCanonicalQuerySync();

  const [mode, setMode] = useState<ConsoleMode>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('preview=1')) {
      return 'preview';
    }
    return 'next';
  });

  if (mode === 'legacy') {
    return (
      <>
        <RouteMetadata />
        <div className="fixed bottom-4 right-4 z-50">
          <button
            type="button"
            onClick={() => setMode('next')}
            className="px-3.5 py-2 rounded-md bg-zinc-950 text-white text-[12px] font-medium shadow-lg border border-zinc-700 hover:bg-zinc-800"
          >
            Switch to Redesigned Shell
          </button>
        </div>
        {environment === 'home' || environment === 'login' ? (
          <Suspense fallback={FALLBACK}>
            <HomeShell />
          </Suspense>
        ) : environment === 'brand' ? (
          <Suspense fallback={FALLBACK}>
            <BrandShell />
          </Suspense>
        ) : (
          <Suspense fallback={FALLBACK}>
            <AdminShell />
          </Suspense>
        )}
      </>
    );
  }

  if (mode === 'preview') {
    return (
      <>
        <RouteMetadata />
        <PreviewHarness onExit={() => setMode('next')} />
      </>
    );
  }

  return (
    <>
      <RouteMetadata />
      <IntegrationsProvider>
        <NextShell
          onOpenLegacy={() => setMode('legacy')}
          onOpenPreview={() => setMode('preview')}
        />
      </IntegrationsProvider>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary sectionLabel="App root">
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
