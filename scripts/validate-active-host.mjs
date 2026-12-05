#!/usr/bin/env node
/**
 * §MILESTONE B — ACTIVE-HOST RESOLUTION VALIDATOR (Batch 2).
 *
 * Executes the REAL module (src/config/activeHost.ts) and proves its rules:
 *   1. localhost / 127.0.0.1 / *.local → `local`
 *   2. demo.mercenta.co.uk → `demo`
 *   3. app.mercenta.co.uk → `production`
 *   4. empty / unknown host → `unknown` (FAIL-CLOSED, never mistaken for prod)
 *   5. resolvePlatformOrigin returns the demo origin on the demo host, the
 *      production origin everywhere else.
 *   6. `doors.ts` derives its origins from the module (no re-hardcode).
 *   7. CORPORATE_HOST is the single corporate hostname.
 *   8. §OWNER RULE (2026-12-05) — `environmentModeForHost` decides the DATA MODE
 *      from the address: demo.mercenta.co.uk → demo data, app.mercenta.co.uk →
 *      live data only, local/unknown → null (the build default stands); and
 *      `src/config/environment.ts` consumes it and REFUSES a switch that would
 *      contradict the address.
 *
 * Mutation-proved able to fail (rule 07): drop any branch in activeHost.ts and
 * the matching assertion below fails.
 */
import { join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const { resolveActiveHost, resolvePlatformOrigin, hostConfig, isDemoHost, isProductionHost, CORPORATE_HOST, environmentModeForHost } =
  await import('../src/config/activeHost.ts');

const cfg = hostConfig();

// ── 1. Local host ──────────────────────────────────────────────────────────
for (const h of ['localhost', '127.0.0.1', 'dev.local']) {
  if (resolveActiveHost(h) === 'local') pass(`local host resolved: ${h}`);
  else fail(`expected ${h} → local, got ${resolveActiveHost(h)}`);
}

// ── 2. Demo host ───────────────────────────────────────────────────────────
const demoHost = cfg.demoUrl.replace(/^https?:\/\//, '').replace(/^www\./, '');
if (resolveActiveHost(demoHost) === 'demo') pass(`demo host resolved: ${demoHost} → demo`);
else fail(`expected demo host → demo, got ${resolveActiveHost(demoHost)}`);
if (!isDemoHost(demoHost)) fail('isDemoHost must be true on the demo host');
if (isDemoHost('app.mercenta.co.uk')) fail('isDemoHost must be false on the production host');

// ── 3. Production host ─────────────────────────────────────────────────────
const prodHost = cfg.productionUrl.replace(/^https?:\/\//, '').replace(/^www\./, '');
if (resolveActiveHost(prodHost) === 'production') pass(`production host resolved: ${prodHost} → production`);
else fail(`expected production host → production, got ${resolveActiveHost(prodHost)}`);
if (!isProductionHost(prodHost)) fail('isProductionHost must be true on the production host');
if (isProductionHost('demo.mercenta.co.uk')) fail('isProductionHost must be false on the demo host');

// ── 4. Fail-closed unknown ─────────────────────────────────────────────────
if (resolveActiveHost('') === 'unknown') pass('empty host fails closed to unknown');
else fail(`empty host must be unknown, got ${resolveActiveHost('')}`);
if (resolveActiveHost('random-external-domain.example') === 'unknown')
  pass('an unrelated host resolves to unknown');
else fail('an unrelated host must resolve to unknown (never production)');

// ── 5. Host-aware platform origin ──────────────────────────────────────────
if (resolvePlatformOrigin(demoHost) === cfg.demoUrl) pass('demo host → demo platform origin');
else fail('demo host must use the demo platform origin');
if (resolvePlatformOrigin(prodHost) === cfg.productionUrl) pass('production host → production origin');
else fail('production host must use the production origin');
if (resolvePlatformOrigin('unrelated.example') === cfg.productionUrl) pass('unknown host defaults to production origin (safe)');
else fail('unknown host must default to the production origin');

// ── 6. doors.ts derives, never re-hardcodes ────────────────────────────────
const doors = existsSync(join(ROOT, 'src/config/doors.ts'))
  ? readFileSync(join(ROOT, 'src/config/doors.ts'), 'utf8')
  : '';
if (!doors.includes('resolvePlatformOrigin') || !doors.includes('./activeHost'))
  fail('doors.ts must derive PLATFORM_ORIGIN from the activeHost module');
else pass('doors.ts derives PLATFORM_ORIGIN from activeHost');
if (doors.includes('https://app.mercenta.co.uk')) fail('doors.ts must not re-hardcode the app origin');
else pass('doors.ts does not re-hardcode the app origin');

// ── 7. Corporate host SSOT ─────────────────────────────────────────────────
if (CORPORATE_HOST === 'mercenta.co.uk') pass('CORPORATE_HOST is the single corporate hostname');
else fail('CORPORATE_HOST must equal mercenta.co.uk');

// ── 8. §OWNER RULE (2026-12-05) — THE ADDRESS DECIDES THE DATA MODE ────────
// demo.mercenta.co.uk → demo data; app.mercenta.co.uk → live data only.
if (environmentModeForHost(demoHost) === 'demo') pass('the demo address decides DEMO data');
else fail(`the demo address must decide demo, got ${environmentModeForHost(demoHost)}`);

if (environmentModeForHost(prodHost) === 'live') pass('the production address decides LIVE data');
else fail(`the production address must decide live, got ${environmentModeForHost(prodHost)}`);

if (environmentModeForHost('localhost') === null)
  pass('local development is not address-fixed (the build default stands)');
else fail('local development must not be address-fixed');

if (environmentModeForHost('') === null)
  pass('an empty/unknown host decides nothing (never mislabelled as live or demo)');
else fail('an empty host must not be address-fixed');

// The data-mode switch CONSUMES the rule and REFUSES a contradictory switch.
const env = existsSync(join(ROOT, 'src/config/environment.ts'))
  ? readFileSync(join(ROOT, 'src/config/environment.ts'), 'utf8')
  : '';
if (env.includes("from './activeHost'") && env.includes('environmentModeForHost'))
  pass('environment.ts consumes the address rule (no host re-detection)');
else fail('environment.ts must consume environmentModeForHost from ./activeHost');
if (env.includes('const HOST_MODE') && env.includes('if (HOST_MODE !== null) return;'))
  pass('the data-mode switch refuses to contradict the address');
else fail('the data-mode switch must refuse to contradict the address (HOST_MODE guard)');

/* §SAMPLE DATA ON THE LANDING OBEYS THE SWITCH (rule 07 — the class, not the
   instance). The platform's entry screen hardcodes a BWS demo-tenant list; it
   rendered unconditionally at first, so the LIVE platform listed three "demo
   tenants". It must be gated by the data mode (isDemo), like the Core brand list. */
const loginSrc = existsSync(join(ROOT, 'src/components/auth/Login.tsx'))
  ? readFileSync(join(ROOT, 'src/components/auth/Login.tsx'), 'utf8')
  : '';
if (loginSrc.includes('BWS_DEMO_PARTNERS'))
  pass('the landing owns the BWS sample-tenant list');
else fail('the landing must own the BWS sample-tenant list (BWS_DEMO_PARTNERS not found)');
if (/isDemo\s*&&\s*\(\s*<section[^>]*aria-labelledby="bws-partners-heading"/.test(loginSrc))
  pass('the BWS sample-tenant list is GATED by the data mode (never on the live platform)');
else fail('the BWS sample-tenant list must be gated by the data mode (isDemo) — it must never render on app.mercenta.co.uk');

console.log(`\nACTIVE-HOST RESOLUTION: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);