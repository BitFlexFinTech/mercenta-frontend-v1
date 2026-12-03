import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App.tsx';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';
import './theme-alpha-shims.css';

import { initSentry } from './lib/monitoring/sentry';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
);

queueMicrotask(() => {
  void initSentry();
});

queueMicrotask(() => {
  import('./config/environment').then((m) => m.hydrateEnvironmentModeFromDb()).catch(() => {});
});
