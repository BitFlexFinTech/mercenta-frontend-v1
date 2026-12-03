import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAppearanceConfig,
  updateAdminAppearanceConfig,
  type LogoShapeMode,
} from '@/lib/api/platformClient';

const STORAGE_KEY = 'mercenta_logo_shape';

interface AppearanceContextValue {
  logoShape: LogoShapeMode;
  savingLogoShape: boolean;
  setLogoShape: (shape: LogoShapeMode) => Promise<void>;
  /** Tailwind corner radius token for rectangular/circle logo containers */
  logoRadiusClass: string;
}

const AppearanceContext = createContext<AppearanceContextValue | null>(null);

function readInitialShape(): LogoShapeMode {
  if (typeof window === 'undefined') return 'rounded';
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'circle' || raw === 'rounded') return raw;
  } catch {
    // non-fatal
  }
  return 'rounded';
}

export const AppearanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [logoShape, setLogoShapeState] = useState<LogoShapeMode>(readInitialShape);
  const [savingLogoShape, setSavingLogoShape] = useState(false);

  useEffect(() => {
    let active = true;
    fetchAppearanceConfig()
      .then((res) => {
        if (!active) return;
        if (res.logoShape === 'circle' || res.logoShape === 'rounded') {
          setLogoShapeState(res.logoShape);
          try {
            window.localStorage.setItem(STORAGE_KEY, res.logoShape);
          } catch {
            // non-fatal
          }
        }
      })
      .catch(() => {
        // fallback to localStorage / default rounded
      });
    return () => {
      active = false;
    };
  }, []);

  const setLogoShape = useCallback(async (shape: LogoShapeMode) => {
    setLogoShapeState(shape);
    try {
      window.localStorage.setItem(STORAGE_KEY, shape);
    } catch {
      // non-fatal
    }
    setSavingLogoShape(true);
    try {
      const updated = await updateAdminAppearanceConfig(shape);
      if (updated?.logoShape === 'circle' || updated?.logoShape === 'rounded') {
        setLogoShapeState(updated.logoShape);
      }
    } catch {
      // keep optimistic UI update if unauthenticated preview session
    } finally {
      setSavingLogoShape(false);
    }
  }, []);

  const logoRadiusClass = logoShape === 'circle' ? 'rounded-full' : 'rounded-lg';

  return (
    <AppearanceContext.Provider
      value={{
        logoShape,
        savingLogoShape,
        setLogoShape,
        logoRadiusClass,
      }}
    >
      {children}
    </AppearanceContext.Provider>
  );
};

export function useAppearance(): AppearanceContextValue {
  const ctx = useContext(AppearanceContext);
  if (!ctx) {
    return {
      logoShape: 'rounded',
      savingLogoShape: false,
      setLogoShape: async () => {},
      logoRadiusClass: 'rounded-lg',
    };
  }
  return ctx;
}

export function useOptionalAppearance(): AppearanceContextValue | null {
  return useContext(AppearanceContext);
}
