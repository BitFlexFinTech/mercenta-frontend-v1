/**
 * §P1 — THE ONE SWITCH.
 *
 * The platform has ONE environment owner: this module. It answers the single
 * question "is the whole platform running in demo, or live?" — and nothing else
 * is allowed to decide that for itself.
 *
 *   · `demo` — seeded data, every external provider SIMULATED, every surface
 *     labelled simulated. Running it requires NO credential at all.
 *   · `live` — real data only. There is NO seed fallback (an empty platform is
 *     the CORRECT live state), and a provider with no configured credentials is
 *     UNAVAILABLE — never silently simulated.
 *
 * The build-time default comes from `VITE_ENVIRONMENT` (anything other than the
 * exact value `live` means `demo`, so the demo host needs no variable). A Super
 * Admin may flip the switch at runtime; that choice is remembered in
 * localStorage and always WINS over the build default.
 *
 * This module is PURE apart from reading the build variable and the browser's
 * localStorage, so its rules can be EXECUTED and proved by
 * `scripts/validate-environment.mjs` — the switch is not merely asserted in
 * prose.
 */
import type { IntegrationMode } from'@/integrations/types';
/* §OWNER RULE (2026-12-05) — the ADDRESS decides the data mode. The rule lives in
   src/config/activeHost.ts (the ONE owner of "which address am I on?") and this
   module — the ONE data-mode switch — consumes it rather than re-detecting the
   host. The relative specifier is deliberate (no second host check here). */
import { environmentModeForHost } from './activeHost';

export type EnvironmentMode ='demo' |'live';

export const ENVIRONMENT_STORAGE_KEY ='mercenta.environment.v1';

/** The build-time default. Only the exact value `live` is live; all else demo. */
function readBuildDefault(): EnvironmentMode {
  const raw = String(
    (typeof import.meta !=='undefined' && import.meta.env?.VITE_ENVIRONMENT) ??''
  )
    .trim()
    .toLowerCase();
  return raw ==='live' ?'live' :'demo';
}

/**
 * §OWNER RULE (2026-12-05) — THE ADDRESS DECIDES THE DATA MODE.
 * The rule itself lives in `src/config/activeHost.ts` (`environmentModeForHost`)
 * and is imported above; it is NOT re-implemented here. One build serves every
 * address: demo.mercenta.co.uk → demo data, app.mercenta.co.uk → live data only.
 */

/** A remembered runtime choice, if the operator has flipped the switch before. */
function readRememberedOverride(): EnvironmentMode | null {
  try {
    if (typeof localStorage ==='undefined') return null;
    const raw = localStorage.getItem(ENVIRONMENT_STORAGE_KEY);
    return raw ==='live' || raw ==='demo' ? raw : null;
  } catch {
    return null;
  }
}

const BUILD_DEFAULT: EnvironmentMode = readBuildDefault();

/**
 * The mode forced by the address, or null when the address does NOT fix it.
 * On the two real addresses this WINS over every other source: a build setting,
 * a remembered override and the database value may never contradict it.
 */
const HOST_MODE: EnvironmentMode | null = environmentModeForHost();

let currentMode: EnvironmentMode = HOST_MODE ?? readRememberedOverride() ?? BUILD_DEFAULT;

const listeners = new Set<() => void>();

/** The one answer to "which environment are we in?". */
export function environmentMode(): EnvironmentMode {
  return currentMode;
}

export function isDemoEnvironment(): boolean {
  return currentMode ==='demo';
}

export function isLiveEnvironment(): boolean {
  return currentMode ==='live';
}

/** The build-time default, shown when the switch has been overridden at runtime. */
export function buildDefaultEnvironmentMode(): EnvironmentMode {
  return BUILD_DEFAULT;
}

/**
 * True when the switch has been flipped AWAY from its effective default.
 * §OWNER RULE — on the two real addresses the mode is FIXED by the address, so
 * nothing counts as "overridden" there and the UI must not offer a reset.
 */
export function isEnvironmentOverridden(): boolean {
  if (HOST_MODE !== null) return false;
  return currentMode !== BUILD_DEFAULT;
}

/**
 * §OWNER RULE — true when THIS ADDRESS fixes the data mode, so the switch is not
 * the operator's to change here (the demo shows demo data, the app shows live).
 */
export function isEnvironmentModeHostFixed(): boolean {
  return HOST_MODE !== null;
}

/** Subscribe to runtime switch changes (used by the toggle UI only). */
export function subscribeEnvironment(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Flip the switch and remember it. Applies atomically: one assignment. */
export function setEnvironmentMode(mode: EnvironmentMode): void {
  if (mode !=='demo' && mode !=='live') return;
  /* §OWNER RULE (2026-12-05) — on demo.mercenta.co.uk / app.mercenta.co.uk the
     ADDRESS decides, and the switch is REFUSED here: a flip could otherwise put
     sample data in front of real users on the live platform. */
  if (HOST_MODE !== null) return;
  currentMode = mode;
  try {
    if (typeof localStorage !=='undefined') localStorage.setItem(ENVIRONMENT_STORAGE_KEY, mode);
  } catch {
    /* private mode — in-memory only */
  }
  for (const l of listeners) l();
}

/** Forget any runtime override and return to the effective default. */
export function resetEnvironmentMode(): void {
  currentMode = HOST_MODE ?? BUILD_DEFAULT;
  try {
    if (typeof localStorage !=='undefined') localStorage.removeItem(ENVIRONMENT_STORAGE_KEY);
  } catch {
    /* private mode — in-memory only */
  }
  for (const l of listeners) l();
}

/**
 * THE DATA LAYER'S SEED FALLBACK IS DEMO-ONLY.
 *
 * Every repository read that would otherwise fall back to seeded fixtures when
 * the database is unconfigured (or a query FAILS) passes its seed through here.
 * In `demo` the seed is returned; in `live` it returns an EMPTY array — so a
 * live platform can never serve a fake row. This is the ONLY place that decision
 * lives.
 */
export function seedFallback<T>(seed: readonly T[]): T[] {
  return currentMode ==='demo' ? seed.slice() : [];
}

/**
 * THE ENVIRONMENT DECIDES A PROVIDER'S DEFAULT MODE.
 *
 * While a provider is unconfigured (never connected, no sandbox), its mode is
 * its registry default. In `demo` that default stands (usually `simulation` — a
 * fully usable simulated provider). In `live` a default of `simulation` resolves
 * to `available` instead, so an unconfigured provider is UNAVAILABLE and can
 * NEVER be treated as simulation.
 *
 * A provider that has POSITIVELY reported a mode before this call (an explicit
 * operator override, or a completed sandbox connect) never reaches here — this
 * function only maps a REGISTRY DEFAULT, so it cannot weaken the fail-closed
 * `isProviderSimulationSafe` rule.
 */
export function environmentDefaultMode(providerDefault: IntegrationMode): IntegrationMode {
  if (currentMode ==='live' && providerDefault ==='simulation') return'available';
  return providerDefault;
}

/* §Batch-0 — PERSIST every environment switch change to Supabase so the
   choice applies on EVERY device. Fail-soft: no DB (demo) or a missing
   table is a silent no-op; the switch keeps working exactly as before. */
subscribeEnvironment(() => {
  void import('@/lib/platform/platformConfig').then((m) => m.writePlatformMode(currentMode)).catch(() => {});
});

/**
 * §Batch-0 — HYDRATE the switch from the database on load.
 *
 * The persisted platform_config value is authoritative across devices; with no
 * DB configured (demo) or before the table exists this is a no-op and the
 * build/local value stands. Never throws.
 */
export async function hydrateEnvironmentModeFromDb(): Promise<void> {
  /* §OWNER RULE (2026-12-05) — a value stored in the database may NEVER
     contradict the address: on demo/app the address decides, so hydration is a
     no-op there. */
  if (HOST_MODE !== null) return;
  try {
    const { readPlatformMode } = await import('@/lib/platform/platformConfig');
    const persisted = await readPlatformMode();
    if (persisted !=='demo' && persisted !=='live') return;
    if (persisted === currentMode) return;
    currentMode = persisted;
    for (const l of listeners) l();
  } catch {
    /* fail-soft — keep the build/local value */
  }
}
