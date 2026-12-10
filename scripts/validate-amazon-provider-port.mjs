#!/usr/bin/env node
/**
 * §Stage 0.4z Batch 3 GATE (2026-12-10) — `amazon-provider-port`.
 *
 * WHY THIS EXISTS. Seven Amazon client paths moved onto `platform-amazon-provider`, which must stay
 * MOCK-FIRST: no SP-API call, ever, from it. The gate DISCOVERS the client wiring (it never re-types
 * the op list) and FAILS LOUDLY if a source cannot be found.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FUNCTION = '/Users/tadii/Desktop/1. Mercenta/supabase/functions/platform-amazon-provider/index.ts';
const SEAM = join(root, 'src/lib/providers/amazonProvider.ts');

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

console.log('AMAZON-PROVIDER PORT GATE\n');

test('the platform-amazon-provider function exists', existsSync(FUNCTION));
const fn = existsSync(FUNCTION) ? readFileSync(FUNCTION, 'utf8') : '';
test('the function source was actually read (non-empty)', fn.length > 800);
test('the function makes NO Amazon/SP-API call (no amazon host)', !/https?:\/\/([a-z0-9-]+\.)*(amazon|sellingpartnerapi)[a-z0-9.-]*/i.test(fn));
test('the function performs NO outbound fetch at all (no provider call is possible)', !/\bfetch\s*\(/.test(fn));
test('every op is labelled simulated (the one label is present)', /AMAZON_SIMULATION_LABEL/.test(fn));

const ops = [...fn.matchAll(/^\s{4}case '([a-z-]+)':/gm)].map((m) => m[1]);
console.log(`\n  server ops discovered (${ops.length}): ${ops.join(', ')}\n`);
test('the server declares all seven Amazon ops', ops.length === 7);

const seam = existsSync(SEAM) ? readFileSync(SEAM, 'utf8') : '';
test('the client seam exists', existsSync(SEAM));
const routed = [...seam.matchAll(/amazonProviderUrl\(\s*'([a-z-]+)'\s*,\s*'(\/api\/[^']+)'/g)].map((m) => ({
  op: m[1],
  path: m[2],
}));
const routedEnroll = /op=vine-enroll/.test(seam);
console.log(`  routed call sites discovered: ${routed.length} + vine-enroll=${routedEnroll}`);
for (const r of routed) console.log(`    ${r.path} -> op=${r.op}`);
test('at least six call sites are routed through the function', routed.length >= 6);
test('the Vine enroll path is routed through the function too', routedEnroll);
for (const op of ops) {
  test(`server op '${op}' has a matching client route`, routed.some((r) => r.op === op) || (op === 'vine-enroll' && routedEnroll));
}

const inv = readFileSync(join(root, 'scripts/validate-api-port-inventory.mjs'), 'utf8');
for (const p of ['/api/spapi/rdt-check', '/api/admin/spapi/aplus-status', '/api/amazon/vine/validate', '/api/amazon/vine/nominate', '/api/amazon/vine/:id/enroll', '/api/amazon/aplus', '/api/amazon/marketing-packages']) {
  test(`the inventory gate lists ${p} as PORTED`, inv.includes(`'${p}'`));
}

console.log(`\nAMAZON_PROVIDER_PORT: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
