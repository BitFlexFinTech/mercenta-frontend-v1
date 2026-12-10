#!/usr/bin/env node
/**
 * §Stage 0.4z Batch 2 GATE (2026-12-10) — `catalog-feed-port`.
 *
 * WHY THIS EXISTS. The two Printful catalogue paths were moved onto `platform-catalog-feed`, which
 * must stay MOCK-FIRST: no Printful call, ever, from this endpoint.
 *   · If a real Printful host is introduced, this FAILS.
 *   · If the client wiring is dropped, the deployed address falls back to `/api/*` (site HTML as
 *     JSON) — this FAILS.
 *   · If the server catalogue and the client's mock DRIFT apart, this FAILS (ONE OWNER, enforced).
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FUNCTION = '/Users/tadii/Desktop/1. Mercenta/supabase/functions/platform-catalog-feed/index.ts';
const SEAM = join(root, 'src/lib/providers/amazonProvider.ts');

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

console.log('CATALOG-FEED PORT GATE\n');

test('the platform-catalog-feed function exists', existsSync(FUNCTION));
const fn = existsSync(FUNCTION) ? readFileSync(FUNCTION, 'utf8') : '';
test('the function source was actually read (non-empty)', fn.length > 500);
test('the function makes NO Printful API call (no printful.com host at all)', !/https?:\/\/(api|files)\.printful\.com/i.test(fn));
test('the function performs NO outbound fetch at all (no provider call is possible)', !/\bfetch\s*\(/.test(fn));

test('the client seam exists', existsSync(SEAM));
const seam = existsSync(SEAM) ? readFileSync(SEAM, 'utf8') : '';
test('the seam routes the feed to platform-catalog-feed when functions are configured', /functions\s*\?\s*`\$\{functions\}\/platform-catalog-feed`/.test(seam));
test('the seam routes the variants to platform-catalog-feed?productId=', /platform-catalog-feed\?productId=/.test(seam));
test('the dev fallback literal /api/catalog-feed is kept', seam.includes("'/api/catalog-feed'"));

/* ── ONE OWNER, PINNED: the server catalogue ids must equal the client mock's ids ─────────────── */
const serverIds = [...fn.matchAll(/\{\s*id:\s*(\d+),\s*type:/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
const mockBlock = seam.slice(seam.indexOf('const MOCK_CATALOG'), seam.indexOf('function mockVariantsFor'));
const clientIds = [...mockBlock.matchAll(/\{\s*id:\s*(\d+),\s*type:/g)].map((m) => Number(m[1])).sort((a, b) => a - b);
console.log(`\n  server catalogue ids: [${serverIds.join(', ')}]`);
console.log(`  client mock ids     : [${clientIds.join(', ')}]\n`);
test('the server catalogue found its products (a lookup returning NOTHING is a failure)', serverIds.length > 0);
test('the client mock catalogue found its products', clientIds.length > 0);
test('the catalogues hold the SAME product ids (they cannot drift)', JSON.stringify(serverIds) === JSON.stringify(clientIds));

/* ── the inventory gate records both paths as ported ─────────────────────────────────────────── */
const inv = readFileSync(join(root, 'scripts/validate-api-port-inventory.mjs'), 'utf8');
for (const p of ['/api/catalog-feed', '/api/catalog-feed/:id']) {
  test(`the inventory gate lists ${p} as PORTED`, inv.includes(`'${p}'`));
}

console.log(`\nCATALOG_FEED_PORT: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
