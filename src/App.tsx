import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { Login } from '@/components/auth/Login';
import HomeShell from '@/components/layout/HomeShell';
import { platformLinksGated } from '@/config/doors';
import { CoreWorkspace } from '@/components/core/CoreWorkspace';
import { BwsWorkspace } from '@/components/bws/BwsWorkspace';
import { TalentWorkspace } from '@/components/talent/TalentWorkspace';
import { AppProvider, useApp } from '@/context/GlobalStateContext';
import { AppearanceProvider } from '@/context/AppearanceContext';

function AppContent() {
  const { session, operatingVertical, environment } = useApp();

  /* §DEMO ENTRY — the marketing homepage is the public landing (`/` IS the
     homepage per the runtime-parity contract), and it stays public even for a
     signed-in tab; the platform is reached from its portal/login path. */
  if (environment === 'home') {
    return (
      <>
        <RouteMetadata />
        <HomeShell />
      </>
    );
  }

  if (environment === 'login') {
    return (
      <>
        <RouteMetadata />
        {/* §REPOINTED 2026-12-05 (owner instruction) — the platform is NEVER
            reachable, and never advertised, from the corporate host. This used
            to render <DoorsNotice /> ("The platform opens soon" + a button to
            the demo). It now renders NOTHING: no message, no button, no link
            (owner instruction — the public site must never show or link the
            backend). */}
        {platformLinksGated() ? null : <Login />}
      </>
    );
  }

  if (!session || !operatingVertical) {
    return (
      <>
        <RouteMetadata />
        <Login />
      </>
    );
  }

  return (
    <>
      <RouteMetadata />
      {operatingVertical === 'bws' ? (
        <BwsWorkspace />
      ) : operatingVertical === 'talent_commerce' ? (
        <TalentWorkspace />
      ) : (
        <CoreWorkspace />
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary sectionLabel="App root">
      <AppearanceProvider>
        <AppProvider>
          <AppContent />
        </AppProvider>
      </AppearanceProvider>
    </ErrorBoundary>
  );
}
