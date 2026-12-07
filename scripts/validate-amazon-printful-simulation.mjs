#!/usr/bin/env node
/**
 * §Integrations Phase 6 GATE (2026-12-07) — `validate-amazon-printful-simulation`.
 *
 * WHY THIS EXISTS. The owner's requirement: the 9 Amazon SP-API and Printful paths must be WORKING
 * SIMULATIONS by default, with a real call only when the provider POSITIVELY resolves to `live`.
 * That is only true if it is CHECKED — a later edit could re-introduce a raw `/api/…` fetch, or make
 * a non-live mode count as live, and nothing would notice.
 *
 * WHAT IT PROVES:
 *   1. The seam exists and exports the two factories + the mock + the real client.
 *   2. Fail-closed: only `'live'` counts as live (no `!== 'simulation'` style loosening).
 *   3. The Mock makes NO network call (`fetch(` / `XMLHttpRequest`).
 *   4. All 9 paths route through the seam, not a raw fetch.
 */
import { readFileSync, existsSync } from 'node:fs';

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

const seam = 'src/lib/providers/amazonProvider.ts';
console.log('AMAZON / PRINTFUL SIMULATION GATE\n');

test('the Amazon seam module exists', existsSync(seam));
const seamSrc = existsSync(seam) ? readFileSync(seam, 'utf8') : '';
test('it exports getAmazonProvider', /export function getAmazonProvider\(/.test(seamSrc));
test('it exports getPrintfulCatalogProvider', /export function getPrintfulCatalogProvider\(/.test(seamSrc));
test('it defines the Mock provider', /export class MockAmazonProvider/.test(seamSrc));
test('it defines the Real provider', /export class RealAmazonProvider/.test(seamSrc));
test("it is FAIL-CLOSED: only 'live' counts as live", /===\s*'live'/.test(seamSrc) && !/!==\s*'simulation'/.test(seamSrc));

const mockBody = seamSrc.slice(seamSrc.indexOf('export class MockAmazonProvider'), seamSrc.indexOf('export class RealAmazonProvider'));
test('the Mock provider makes NO network call (no fetch / XMLHttpRequest)', !/\bfetch\s*\(|XMLHttpRequest/.test(mockBody));

/* ── the 7 Amazon paths route through the seam ─────────────────────────────────────────────── */
const pc = readFileSync('src/lib/api/platformClient.ts', 'utf8');
const pcPaths = [
  ['/api/spapi/rdt-check', 'rdtCheck'],
  ['/api/admin/spapi/aplus-status', 'aplusStatus'],
  ['/api/amazon/vine/validate', 'vineValidate'],
  ['/api/amazon/vine/nominate', 'vineNominate'],
  ['/api/amazon/aplus', 'submitAPlus'],
  ['/api/amazon/marketing-packages', 'createMarketingPackage'],
];
for (const [path, method] of pcPaths) {
  test(`platformClient no longer fetches ${path} directly`, !pc.includes(`apiRequest('${path}'`) && !pc.includes(`apiRequest(\`${path}`));
  test(`platformClient routes to the seam (${method})`, new RegExp(`getAmazonProvider\\(\\)\\.${method}`).test(pc));
}
test('platformClient routes the Vine enroll path through the seam', /getAmazonProvider\(\)\.vineEnroll/.test(pc));

/* ── the 2 Printful catalog paths route through the seam ───────────────────────────────────── */
const cat = readFileSync('src/data/talent/catalogData.ts', 'utf8');
test('catalogData no longer fetches /api/catalog-feed directly', !cat.includes("fetch('/api/catalog-feed'") && !cat.includes('fetch(`/api/catalog-feed/'));
test('catalogData routes the feed through the seam', /getPrintfulCatalogProvider\(\)\.catalogFeed/.test(cat));
test('catalogData routes the variants through the seam', /getPrintfulCatalogProvider\(\)\.catalogVariants/.test(cat));

console.log(`\nAMAZON_PRINTFUL_SIMULATION: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
