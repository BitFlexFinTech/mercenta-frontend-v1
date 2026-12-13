import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { RouteMetadata } from '@/components/shared/RouteMetadata';
import { Login } from '@/components/auth/Login';
/* §APP LANDING (2026-12-13) — the app's landing is the SIGN-IN, never the public homepage. The old
   `src/components/layout/HomeShell.tsx` (the marketing homepage shell) was DELETED in the same change
   as dead code: nothing imported or rendered it here any more. Guarded by `validate-dead-code-absent`. */
import { platformLinksGated } from '@/config/doors';
import { CoreWorkspace } from '@/components/core/CoreWorkspace';
import { BwsWorkspace } from '@/components/bws/BwsWorkspace';
import { TalentWorkspace } from '@/components/talent/TalentWorkspace';
import { AppProvider, useApp } from '@/context/GlobalStateContext';
import { AppearanceProvider } from '@/context/AppearanceContext';

function AppContent() {
  const { session, operatingVertical, environment } = useApp();

  /* §APP LANDING (2026-12-13, OWNER INSTRUCTION) — THE APP NEVER SHOWS THE MARKETING HOMEPAGE.
     The owner's own screenshot proved `app.mercenta.co.uk` could render the public homepage: that is
     the `home` environment, reached when a stored session is reset because its brand is no longer
     known (`setEnvironment('home')`). The marketing homepage belongs to `mercenta.co.uk`; the app's
     landing is the SIGN-IN. (The old `HomeShell` file was deleted in the same change; see the note at
     the top of this file.) */
  if (environment === 'home') {
    return (
      <>
        <RouteMetadata />
        {platformLinksGated() ? null : <Login />}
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
