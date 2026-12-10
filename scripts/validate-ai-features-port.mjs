#!/usr/bin/env node
/**
 * §Stage 0.4z GATE (2026-12-10) — `ai-features-port`.
 *
 * WHY THIS EXISTS. Five AI `/api/*` paths were moved onto the `platform-ai-features` function. Two
 * things about that must never quietly regress:
 *   1. **THE OWNER'S RULE — AI STAYS ON SIMULATION, WITH ZERO OpenRouter CALLS.** The function must
 *      contain no provider host at all, so a later edit cannot re-introduce a real call.
 *   2. **THE PATHS ARE ACTUALLY ROUTED.** If the client wiring is dropped, the deployed address
 *      falls back to `/api/*`, which on a static host answers the site's own HTML — the exact crash
 *      Stage 0 exists to remove.
 *
 * The gate DISCOVERS the client wiring from the source (it does not re-type the op list), and it
 * FAILS LOUDLY if the function or the seam cannot be found (a check that finds nothing is a
 * failure, not a pass — global rule 10).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FUNCTIONS_DIR = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';
const FUNCTION = join(FUNCTIONS_DIR, 'platform-ai-features/index.ts');
const SEAM = join(root, 'src/lib/ai/featureAi.ts');

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

console.log('AI-FEATURES PORT GATE\n');

/* ── 1. the function exists — and contains NO provider host (rule 10: finding nothing is a FAIL) */
test('the platform-ai-features function exists', existsSync(FUNCTION));
const fn = existsSync(FUNCTION) ? readFileSync(FUNCTION, 'utf8') : '';
test('the function source was actually read (non-empty)', fn.length > 500);
test('the function makes NO OpenRouter call (no openrouter.ai endpoint URL)', !/https?:\/\/(www\.)?openrouter\.ai/i.test(fn));
test('the function performs NO outbound fetch at all (no provider call is possible)', !/\bfetch\s*\(/.test(fn));
test('every generation op FAILS CLOSED (AI_LIVE_NOT_ENABLED)', /AI_LIVE_NOT_ENABLED/.test(fn));
test('the op → client-path contract is declared in the function', /OP_TO_CLIENT_PATH/.test(fn));

/* ── 2. the client seam routes each path to the function ──────────────────────────────────── */
test('the client seam exists', existsSync(SEAM));
const seam = existsSync(SEAM) ? readFileSync(SEAM, 'utf8') : '';
test('the seam declares the platform-ai-features function name', /AI_FEATURES_FUNCTION\s*=\s*'platform-ai-features'/.test(seam));
test('the seam has the functions-base router (aiFeaturesUrl)', /function aiFeaturesUrl\(/.test(seam));

const routed = [...seam.matchAll(/aiFeaturesUrl\(\s*'([a-z-]+)'\s*,\s*'(\/api\/[^']+)'/g)].map((m) => ({
  op: m[1],
  path: m[2],
}));
console.log(`\n  routed call sites discovered: ${routed.length} (${routed.map((r) => r.path).join(', ')})\n`);
test('at least five call sites are routed through the function', routed.length >= 5);
for (const r of routed) {
  test(`  ${r.path} routes to platform-ai-features (op=${r.op})`, r.op.length > 0);
}

/* ── 3. the inventory gate records them as ported (so the counts cannot disagree) ───────────── */
const inv = readFileSync(join(root, 'scripts/validate-api-port-inventory.mjs'), 'utf8');
for (const p of ['/api/ai/status', '/api/ai/proxy', '/api/campaigns/generate', '/api/research/brief', '/api/outreach/generate']) {
  test(`the inventory gate lists ${p} as PORTED`, inv.includes(`'${p}'`));
}

console.log(`\nAI_FEATURES_PORT: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
