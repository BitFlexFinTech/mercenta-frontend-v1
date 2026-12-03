import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { Login } from '@/components/auth/Login';
import { CoreWorkspace } from '@/components/core/CoreWorkspace';
import { BwsWorkspace } from '@/components/bws/BwsWorkspace';
import { TalentWorkspace } from '@/components/talent/TalentWorkspace';
import { AppProvider, useApp } from '@/context/GlobalStateContext';
import { AppearanceProvider } from '@/context/AppearanceContext';

function AppContent() {
  const { session, operatingVertical, environment } = useApp();

  if (!session || !operatingVertical || environment === 'login' || environment === 'home') {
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
