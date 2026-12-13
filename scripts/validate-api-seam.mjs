#!/usr/bin/env node
/**
 * §Stage 0 — the API-seam gate.
 *
 * WHY THIS EXISTS. Every platform screen reaches its back-end through `/api/...`
 * via `apiRequest` (src/lib/api/platformClient.ts). Two defects lived here:
 *   1. the `/api/...` URL had NO single owner — each call built its own path; and
 *   2. on the STATIC host an `/api/...` call answers with the site's HTML page, so
 *      `response.json()` threw "Unexpected token '<'" and CRASHED the whole screen.
 *
 * The fix (2026-12-06) gives the base ONE owner (src/lib/api/apiBase.ts) and makes
 * `apiRequest` FAIL CLOSED on a non-JSON reply. This gate fails if either half is
 * undone: a raw-path fetch returns, the fail-closed guard is removed, or the one
 * base owner disappears.
 */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fails = [];
const readOrNull = (p) => {
  try {
    return readFileSync(join(root, p), 'utf8');
  } catch {
    return null;
  }
};

const base = readOrNull('src/lib/api/apiBase.ts');
const client = readOrNull('src/lib/api/platformClient.ts');

if (base === null) {
  fails.push('src/lib/api/apiBase.ts is MISSING — the ONE owner of the /api/* base is gone');
} else {
  if (!/export function apiBase\b/.test(base)) fails.push('apiBase.ts must export apiBase()');
  if (!/export function apiUrl\b/.test(base)) fails.push('apiBase.ts must export apiUrl()');
  if (!/export function setApiBase\b/.test(base)) fails.push('apiBase.ts must export setApiBase()');
  if (!base.includes("'/api'")) fails.push("apiBase.ts must default to '/api' so a dev run is unchanged");
  if (!base.includes('replace(/^\\/api')) {
    fails.push('apiUrl() must strip the leading /api, so the default mapping stays an IDENTITY');
  }
}

if (client === null) {
  fails.push('src/lib/api/platformClient.ts is MISSING');
} else {
  const start = client.indexOf('async function apiRequest');
  const body = start === -1 ? '' : client.slice(start);
  if (start === -1) fails.push('apiRequest is missing from platformClient.ts');
  if (/fetch\(path,/.test(body)) {
    fails.push('apiRequest still fetches a RAW path — it must go through apiUrl(path) (the seam was bypassed)');
  }
  if (!client.includes('fetch(apiUrl(path)')) {
    fails.push('apiRequest must fetch apiUrl(path) (the ONE base), not a hand-built path');
  }
  /* §Stage 0.3b — the admin overview must be served by Supabase when configured (the
     static host has no `/api`); the literal function name is the contract. */
  if (client.includes('fetchAdminOverview') && !client.includes('platform-admin-overview')) {
    fails.push('fetchAdminOverview must route to the `platform-admin-overview` Supabase function when configured (§Stage 0.3b)');
  }
  /* §R39 (2026-12-13) — REPOINTED from §Stage 0.3j. The OLD contract required supabaseFunctionsBase()
     to be DEMO-GATED on isDemoEnvironment(), because demo and app shared ONE database and the functions
     served demo fixtures. §R38 gave `app` its OWN Supabase project, so that premise is FALSE, and the old
     check would now PIN A DEFECT: on `app` the base returned null, so R8-M1's onboarding save and R8-M3's
     image upload failed closed. THE CURRENT CONTRACT: the base must come from the ONE address→project
     owner (`src/config/supabaseProjects.ts → functionsBaseForHost`) so demo reads the demo project's
     functions and `app` reads its OWN — and it must NOT be demo-gated. The check stays confined to the
     function BODY (`[^}]*`) so a later function's `isDemoEnvironment` call cannot satisfy it. */
  const sfb = client.match(/function supabaseFunctionsBase\s*\([^)]*\)\s*:[^{]*\{([^}]*)\}/);
  if (!sfb) {
    fails.push('supabaseFunctionsBase() is MISSING from platformClient.ts (§R39)');
  } else {
    if (!sfb[1].includes('functionsBaseForHost')) {
      fails.push('supabaseFunctionsBase() must take its base from the ONE address→project owner (§R39 — functionsBaseForHost in src/config/supabaseProjects.ts)');
    }
    if (sfb[1].includes('isDemoEnvironment')) {
      fails.push('supabaseFunctionsBase() must NOT be demo-gated (§R39 REPOINTED — the functions are per-project now, not demo-only)');
    }
  }
  if (!body.includes('API_UNAVAILABLE')) {
    fails.push('apiRequest must FAIL CLOSED on a non-JSON reply (API_UNAVAILABLE) — the crash defect');
  }
  if (!body.includes("application/json")) {
    fails.push('apiRequest must check the reply content-type before parsing it as JSON');
  }
}

if (fails.length) {
  console.error('✗ API-seam gate FAILED:');
  for (const m of fails) console.error(`   - ${m}`);
  process.exit(1);
}
console.log('✓ API-seam gate PASSED — one /api base owner, apiRequest routes through it, non-JSON replies fail closed.');
