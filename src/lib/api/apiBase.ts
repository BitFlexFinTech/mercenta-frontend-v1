/**
 * §Stage 0 — THE ONE OWNER of "where do the platform's /api/* calls go?".
 *
 * Every platform screen reaches its back-end through `/api/...`. In a development
 * run that is `server.ts` (the local Node server). On the STATIC host there is no
 * server, so `/api/...` answers with the site's own HTML page and the app tries to
 * read HTML as JSON — the "Unexpected token '<'" failure.
 *
 * §Stage 0 moves those calls onto Supabase (the platform's single back-end, no
 * VPS). This module is the ONE place that decides the base, so the switch is a
 * single value (`VITE_API_BASE`) instead of an edit in every screen — the same
 * pattern `src/lib/integrations/connectClient.ts → functionsBase()` already uses
 * for the Integrations functions.
 *
 *   · default  → `/api`   (development: server.ts; a host proxy if one exists)
 *   · Supabase → `${VITE_SUPABASE_URL}/functions/v1/<function>`  (set VITE_API_BASE)
 *
 * Nothing else may build an `/api/...` URL by hand.
 */

/** The build-time base from `VITE_API_BASE`, or `/api` when unset. Never empty. */
export function defaultApiBase(): string {
  const raw =
    typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_BASE
      ? String((import.meta as unknown as { env: Record<string, string> }).env.VITE_API_BASE).trim()
      : '';
  return raw ? raw.replace(/\/+$/, '') : '/api';
}

let runtimeBase: string | null = null;

/** The base every `/api/*` call is built from. */
export function apiBase(): string {
  return runtimeBase ?? defaultApiBase();
}

/** Point the whole platform at a different base (used by tests / an operator). */
export function setApiBase(base: string | null): void {
  runtimeBase = base && base.trim() ? base.trim().replace(/\/+$/, '') : null;
}

/**
 * Join a canonical `/api/...` path onto the active base.
 *
 * With the default base this is an IDENTITY (`/api/admin/overview?x=1` →
 * `/api/admin/overview?x=1`), so switching the base cannot silently change a call
 * that was left untouched. An absolute http(s) URL is returned unchanged.
 */
export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  const base = apiBase();
  const rel = path.replace(/^\/api(?=\/|$)/, '').replace(/^\/+/, '');
  return rel ? `${base}/${rel}` : base;
}
