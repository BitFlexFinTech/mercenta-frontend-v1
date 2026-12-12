/**
 * §R38 (owner decision 4, 2026-12-12) — THE ONE OWNER OF "WHICH SUPABASE PROJECT DOES THIS ADDRESS USE".
 *
 * WHY THIS EXISTS. `demo.mercenta.co.uk` and `app.mercenta.co.uk` used to share ONE Supabase project, so
 * a write on the demonstration copy could land in the rows a real brand reads. The owner's decision: the
 * live app gets its OWN project, the demo keeps the current one, and **ONE build carries BOTH projects'
 * PUBLIC (anon) keys, choosing by ADDRESS** — exactly as `activeHost.ts` already chooses the data mode.
 *
 * THE RULES THIS MODULE ENFORCES, and which must never be weakened anywhere in the browser bundle:
 *   1. ONLY a public key is ever read here. The privileged service key lives in the server-side functions
 *      and must NEVER reach the browser.
 *   2. The demo address may ONLY read the demo project; the app address may ONLY read the app project.
 *   3. A missing app project FAILS CLOSED — no credentials, no client. It must NEVER fall back to the
 *      demo project, because that would show sample data to a real brand.
 *
 * It is PURE (a hostname and an env reader, both injectable), so it is EXECUTED and proved by
 * `scripts/validate-supabase-project-separation.mjs`.
 */
import { resolveActiveHost } from './activeHost';

export type SupabaseProjectId = 'demo' | 'app';

export interface ProjectCredentials {
  url: string | undefined;
  publicKey: string | undefined;
}

/** An env reader. Injectable so the gate can run this module with known values. */
export type EnvReader = (key: string) => string | undefined;

const ambientEnv: EnvReader = (key) => {
  const v = typeof import.meta !== 'undefined' ? (import.meta as any).env?.[key] : undefined;
  const s = String(v ?? '').trim();
  return s.length > 0 ? s : undefined;
};

/**
 * The DEMO project's env NAMES — the current project, which `demo.mercenta.co.uk` reads today.
 * These two names were the ONLY Supabase names the platform had before §R38; they are unchanged.
 */
export const DEMO_PROJECT_ENV = {
  url: 'VITE_SUPABASE_URL',
  publicKey: 'VITE_SUPABASE_ANON_KEY',
} as const;

/**
 * The APP project's env NAMES — the ONLY two knobs to turn when the new project exists (§R38 step 4).
 * They are deliberately NEW names: an old build cannot accidentally pick up the live database, and the
 * live database cannot be served to the demo by a stale value.
 */
export const APP_PROJECT_ENV = {
  url: 'VITE_APP_SUPABASE_URL',
  publicKey: 'VITE_APP_SUPABASE_ANON_KEY',
} as const;

function readPair(names: { url: string; publicKey: string }, read: EnvReader): ProjectCredentials {
  return { url: read(names.url), publicKey: read(names.publicKey) };
}

/** The demo project's PUBLIC credentials (empty when unconfigured — never invented). */
export function demoCredentials(read: EnvReader = ambientEnv): ProjectCredentials {
  return readPair(DEMO_PROJECT_ENV, read);
}

/** The app project's PUBLIC credentials (empty until §R38 step 4 supplies them — never invented). */
export function appCredentials(read: EnvReader = ambientEnv): ProjectCredentials {
  return readPair(APP_PROJECT_ENV, read);
}

/**
 * Which project the running address is allowed to read.
 * Fails safe the same way the rest of the platform does: only the production host is the live app;
 * every other host (demo, localhost, unknown) is the demo project.
 */
export function projectIdForHost(hostname?: string): SupabaseProjectId {
  return resolveActiveHost(hostname) === 'production' ? 'app' : 'demo';
}

/** The PUBLIC credentials for a project id. */
export function credentialsForProject(id: SupabaseProjectId, read: EnvReader = ambientEnv): ProjectCredentials {
  return id === 'app' ? appCredentials(read) : demoCredentials(read);
}

/**
 * The PUBLIC credentials the running address must use.
 * RULE 3 IN THE HEADER LIVES HERE: the app host gets the APP project ONLY. If that project is not
 * configured, this returns empty credentials so the client fails closed — it does not borrow the demo's.
 */
export function credentialsForHost(hostname?: string, read: EnvReader = ambientEnv): ProjectCredentials {
  return credentialsForProject(projectIdForHost(hostname), read);
}
