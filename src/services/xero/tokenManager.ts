/** §Xero — OAuth 2.0 token lifecycle manager.
 * Auth code flow, proactive refresh 5min before expiry, token rotation,
 * per-tenant concurrency lock, demo mode fallback.
 */
import { isXeroDemoMode } from './xeroClient';
import { supabase } from '@/lib/supabase';
import { logSync } from './syncEngine';

const refreshLocks = new Map<string, Promise<TokenResult>>();

interface TokenResult { accessToken: string; refreshToken: string; error?: string; needsReauth?: boolean; }

interface DemoToken { accessToken: string; refreshToken: string; expiresAt: number; }
const demoTokenStore = new Map<string, DemoToken>();

function getOrCreateDemoToken(partnerId: string): DemoToken {
  let t = demoTokenStore.get(partnerId);
  if (!t) {
    t = {
      accessToken: 'xero-demo-access-token-' + partnerId.slice(0, 8),
      refreshToken: 'xero-demo-refresh-token-' + partnerId.slice(0, 8),
      expiresAt: Date.now() + 30 * 60 * 1000,
    };
    demoTokenStore.set(partnerId, t);
  }
  return t;
}

/**
 * §PHASE B (2026-10-13) — the Authorization header `xero-token` now REQUIRES.
 *
 * That function writes `xero_connections` with the service-role key and returns
 * tokens, so it now demands a verified operator session (it previously accepted
 * anonymous callers). Without this header it answers 403 — which is the correct
 * outcome, so an absent session is deliberately not worked around here.
 */
async function authHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const session = supabase ? (await supabase.auth.getSession()).data.session : null;
    if (session?.access_token) headers.Authorization = `Bearer ${session.access_token}`;
  } catch {
    /* No session available — the Edge Function refuses, which is correct. */
  }
  return headers;
}

export function buildAuthorizationUrl(clientId: string, redirectUri: string, state: string): string {
  const scopes = ['openid', 'profile', 'email', 'accounting.transactions', 'accounting.contacts', 'accounting.settings', 'offline_access'];
  const params = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirectUri, scope: scopes.join(' '), state });
  return 'https://login.xero.com/identity/connect/authorize?' + params.toString();
}

export async function exchangeCodeForTokens(
  code: string, clientId: string, redirectUri: string,
): Promise<{ accessToken: string; refreshToken: string; expiresAt: number; error?: string }> {
  /* §Stage 0.4x (2026-12-10) — PLATFORM-LEVEL: no partnerId is sent. Xero is Mercenta's own company
     connection (set up once by the Super Admin), so the function writes the PLATFORM row. */
  if (isXeroDemoMode()) {
    const t = getOrCreateDemoToken(PLATFORM_XERO_KEY);
    await logSync(null, 'token_refresh', 0, true, null, 1);
    return { accessToken: t.accessToken, refreshToken: t.refreshToken + '-rotated', expiresAt: t.expiresAt };
  }
  const baseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://jcjevaepsweoeiawfurr.supabase.co';
  const edgeUrl = `${baseUrl}/functions/v1/xero-token`;
  try {
    const res = await fetch(edgeUrl, {
      method: 'POST',
      headers: await authHeaders(),
      body: JSON.stringify({ code, redirectUri, grantType: 'authorization_code' }),
    });
    if (!res.ok) { const text = await res.text(); return { accessToken: '', refreshToken: '', expiresAt: 0, error: text }; }
    const data = await res.json() as { accessToken: string; refreshToken: string; expiresIn: number };
    const expiresAt = Date.now() + data.expiresIn * 1000;
    return { accessToken: data.accessToken, refreshToken: data.refreshToken, expiresAt };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { accessToken: '', refreshToken: '', expiresAt: 0, error: msg };
  }
}
/** §Stage 0.4x — the one key the PLATFORM-scope demo token is cached under (no brand involved). */
const PLATFORM_XERO_KEY = 'platform';

/**
 * §Stage 0.4x (2026-12-10) — AUTO-REFRESH IS NOW SERVER-SIDE, AND IT NEEDS NO BRAND.
 *
 * THE DEFECT THIS FIXES. This used to read `access_token` / `refresh_token` from the plaintext
 * columns — which migration 041 EMPTIED, so the refresh was handed an empty string and could only
 * ever fail. The tokens now live in Vault, which a browser must never read, so the browser asks the
 * FUNCTION to refresh: no token is supplied and `xero-token` reads the stored one from Vault itself.
 */
export async function ensureFreshToken(): Promise<{
  accessToken: string; refreshToken: string; error?: string; needsReauth?: boolean;
}> {
  if (isXeroDemoMode()) {
    const t = getOrCreateDemoToken(PLATFORM_XERO_KEY);
    if (Date.now() >= t.expiresAt - 5 * 60 * 1000) t.expiresAt = Date.now() + 30 * 60 * 1000;
    return { accessToken: t.accessToken, refreshToken: t.refreshToken };
  }
  const existing = refreshLocks.get(PLATFORM_XERO_KEY);
  if (existing) return await existing;
  const p = performTokenRefresh();
  refreshLocks.set(PLATFORM_XERO_KEY, p);
  try { return await p; } finally { refreshLocks.delete(PLATFORM_XERO_KEY); }
}

async function performTokenRefresh(): Promise<{
  accessToken: string; refreshToken: string; error?: string; needsReauth?: boolean;
}> {
  const baseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://jcjevaepsweoeiawfurr.supabase.co';
  const edgeUrl = `${baseUrl}/functions/v1/xero-token`;

  let lastError = '';
  try {
    const res = await fetch(edgeUrl, {
      method: 'POST',
      headers: await authHeaders(),
      /* NO refreshToken: the function reads the stored one from Vault. */
      body: JSON.stringify({ grantType: 'refresh_token' }),
    });
    if (res.ok) {
      const data = await res.json() as { accessToken: string; refreshToken: string; expiresIn: number };
      // Edge Function already updated the platform row; sync_log handled server-side
      return { accessToken: data.accessToken, refreshToken: data.refreshToken };
    }
    const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
    lastError = errBody.error ?? `HTTP ${res.status}`;
  } catch (err) { lastError = err instanceof Error ? err.message : 'Unknown'; }
  return { accessToken: '', refreshToken: '', error: lastError, needsReauth: true };
}