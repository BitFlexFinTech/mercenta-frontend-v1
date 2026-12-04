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

const { resolveActiveHost, resolvePlatformOrigin, hostConfig, isDemoHost, isProductionHost, CORPORATE_HOST } =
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

console.log(`\nACTIVE-HOST RESOLUTION: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);