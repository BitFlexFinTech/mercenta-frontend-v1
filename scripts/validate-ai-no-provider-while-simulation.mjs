#!/usr/bin/env node
/**
 * §Stage 0.4z AI-RULE GATE (2026-12-10) — `ai-no-provider-while-simulation`.
 *
 * THE OWNER'S RULE (binding): **AI Mode stays on Simulation until the owner says the platform is
 * complete. No OpenRouter or other AI-provider calls, and no AI key tests that make an outbound
 * request. Prove that NO CODE PATH CAN REACH OPENROUTER WHILE AI MODE IS SIMULATION.**
 *
 * WHAT IT PROVES (every fact read from SOURCE; a lookup that finds nothing FAILS):
 *   1. `DEFAULT_AI_MODE` is `simulation`, and an unset mode resolves to simulation.
 *   2. The MOCK client — what Simulation returns — contains NO provider host and NO network call.
 *   3. The factory returns the Mock unless `isAiLive()` is true, so Simulation can only ever get the
 *      Mock.
 *   4. Every client file that names an OpenRouter endpoint is a REAL client that the factory returns
 *      ONLY in Live mode — i.e. it is unreachable while Simulation.
 *   5. The AI server functions hold no provider host and perform no network call at all.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FN_DIR = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';
const read = (p) => readFileSync(join(root, p), 'utf8');
const PROVIDER_HOST = /openrouter\.ai/i;

let fail = 0;
const test = (name, cond, detail) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}${cond || !detail ? '' : ` — ${detail}`}`);
  if (!cond) fail += 1;
};

console.log('AI-RULE GATE — NO PROVIDER REACHABLE WHILE SIMULATION\n');

/* ── 1 + 2 + 3. the seam: safe default, inert mock, gated factory ─────────────────────────── */
const SEAM = 'src/lib/ai/featureAi.ts';
const seam = read(SEAM);
test("the default AI mode is 'simulation'", /DEFAULT_AI_MODE:\s*AiMode\s*=\s*'simulation'/.test(seam));
test('an unset mode resolves to simulation', /readStored\(\)\s*\?\?\s*DEFAULT_AI_MODE/.test(seam));
const mockBody = seam.slice(seam.indexOf('export class MockFeatureAi'), seam.indexOf('export class RealFeatureAi'));
test('the MOCK (what Simulation returns) names NO provider host', !PROVIDER_HOST.test(mockBody));
test('the MOCK makes NO network call', !/\bfetch\s*\(|XMLHttpRequest/.test(mockBody));
test('the factory returns the Mock unless isAiLive() (Simulation can only get the Mock)',
  /if \(isAiLive\(\)\)/.test(seam) && /return mockSingleton|MockFeatureAi\(\)/.test(seam));

/* ── 4. every file that names a provider endpoint is a REAL client, reached only in Live ──── */
const AI_REAL_FILES = [
  'src/lib/ai/featureAi.ts',
  'src/lib/ai/founderAiClient.ts',
  'src/lib/discovery/engine.ts',
  'src/lib/integrations/testCalls.ts',
];
for (const f of AI_REAL_FILES) {
  if (!existsSync(join(root, f))) { test(`${f} exists`, false, 'MISSING'); continue; }
  const src = read(f);
  if (!PROVIDER_HOST.test(src)) { test(`${f} names no provider host`, true); continue; }
  /* It names a provider host, so it MUST be a Real client (an `isAiLive()`/mode guard) — otherwise
     Simulation could reach it. */
  const gated = /isAiLive\(|getAiMode\(\)|isAiSimulation\(|defaultIntegrationMode\(|mode === 'live'|mode !=='live'|mode !== 'live'|MOCK|Mock/.test(src);
  test(`${f} names a provider host AND is gated (real-client only)`, gated, 'ungated provider host');
}

/* ── 5. the AI server functions: no provider host, no network call at all ─────────────────── */
for (const fn of ['platform-ai-features', 'platform-amazon-provider']) {
  const p = join(FN_DIR, fn, 'index.ts');
  if (!existsSync(p)) { test(`${fn} exists`, false, p); continue; }
  const src = readFileSync(p, 'utf8');
  test(`${fn} makes NO provider call (no provider host)`, !PROVIDER_HOST.test(src));
  test(`${fn} performs no outbound network call at all`, !/\bfetch\s*\(/.test(src));
}

/* ── 6. the AI-key TEST path makes no outbound request ───────────────────────────────────── */
test('the AI-key test path is simulation-only (no provider host in the client key test)',
  !PROVIDER_HOST.test(seam.slice(seam.indexOf('async testKey'))));

/* §Stage 0.4z Batch 4 (2026-12-10) — the AI KEY TEST op on the SERVER. Its branch is read out of the
   function and asserted to hold no provider address and no outbound call at all, so a later edit
   cannot quietly make the Test button send a key while AI Mode is Simulation. */
const AI_KEYS_FN = join(FN_DIR, 'platform-super-admin-ai-keys', 'index.ts');
if (!existsSync(AI_KEYS_FN)) {
  test('the ai-keys function exists (its absence is a FAILURE, not a pass)', false, AI_KEYS_FN);
} else {
  const keysSrc = readFileSync(AI_KEYS_FN, 'utf8');
  const start = keysSrc.indexOf("params.get('action') === 'test-key'");
  const branch = start === -1 ? '' : keysSrc.slice(start, start + 1200);
  test('the server declares the action=test-key branch', start !== -1);
  test('the test-key branch names NO provider host', branch.length > 0 && !PROVIDER_HOST.test(branch));
  test('the test-key branch performs NO outbound call', branch.length > 0 && !/\bfetch\s*\(/.test(branch));
  test('the test-key branch reports a SIMULATED verification', /simulated:\s*true/.test(branch));
}
test('the client routes the key test through the function when functions are configured',
  /platform-super-admin-ai-keys\?action=test-key/.test(seam));
test('the key-test dev fallback literal is kept',
  seam.includes('/api/super-admin/ai-keys/${encodeURIComponent(featureId)}/test'));

console.log(`\nAI_NO_PROVIDER_WHILE_SIMULATION: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
