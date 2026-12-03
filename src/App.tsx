import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { Login } from '@/components/auth/Login';
import HomeShell from '@/components/layout/HomeShell';
import { platformLinksGated } from '@/config/doors';
import { DoorsNotice } from '@/components/marketing/DoorsNotice';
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
        {platformLinksGated() ? <DoorsNotice /> : <Login />}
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
