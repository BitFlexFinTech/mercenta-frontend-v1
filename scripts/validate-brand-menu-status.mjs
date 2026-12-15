#!/usr/bin/env node
/**
 * §R55b — THE BRAND MENU HONESTY GATE.
 *
 * FAILS when a brand menu item has no declared stage (the "visible but not working" defect that
 * shipped once), when a status entry names a view the menu does not have (drift), when a non-live
 * entry lacks a plain-English reason, when a stage is outside the declared vocabulary, or when the
 * sidebar/banner stop reading the ONE owner.
 *
 * DISCOVERY, NOT A COPIED LIST (rule 09/10): the menu ids are parsed from
 * `src/components/layout/Sidebar.tsx` → `CORE_BRAND_NAV_ITEMS`; the stages from
 * `src/next/screens/brand/brandViewStatus.ts`. A scan that finds nothing is a FAILURE.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0;
let failures = 0;
function test(name, ok, detail = '') {
  checks += 1;
  if (ok) console.log(`✓ ${name}`);
  else {
    failures += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const sidebar = readFileSync(join(ROOT, 'src/components/layout/Sidebar.tsx'), 'utf8');
const owner = readFileSync(join(ROOT, 'src/next/screens/brand/brandViewStatus.ts'), 'utf8');
const workspace = readFileSync(join(ROOT, 'src/components/core/CoreWorkspace.tsx'), 'utf8');

/* ── discovery ─────────────────────────────────────────────────────────────── */
const menuBlock = sidebar.split('const CORE_BRAND_NAV_ITEMS')[1]?.split('];')[0] ?? '';
const menuIds = [...menuBlock.matchAll(/\{\s*id:\s*'([^']+)'/g)].map((m) => m[1]);

const statusBlock = owner.split('export const BRAND_VIEW_STATUS')[1]?.split('};')[0] ?? '';
const statusKeys = [...statusBlock.matchAll(/^\s{2}([a-z_]+):\s*\{/gm)].map((m) => m[1]);
const statusEntries = [...statusBlock.matchAll(/^\s{2}([a-z_]+):\s*\{([^}]*)\}/gm)].map((m) => ({
  id: m[1],
  body: m[2],
}));

const stageUnion = owner.split('export type BrandViewStage')[1]?.split('export interface')[0] ?? '';
const stages = [...stageUnion.matchAll(/\|\s*'([a-z_]+)'/g)].map((m) => m[1]);

/* ── 1. the discovery must find something ─────────────────────────────────── */
test('A the brand menu was discovered (a scan of nothing is a FAILURE)', menuIds.length > 0, `found ${menuIds.length}`);
test('A2 the status map was discovered (a scan of nothing is a FAILURE)', statusKeys.length > 0, `found ${statusKeys.length}`);
test('A3 the stage vocabulary was discovered', stages.length >= 5, `found ${stages.length}`);
test('A4 discovery is PROVED able to find a known id', menuIds.includes('vendor_orders'));

/* ── 2. no gaps, no drift ──────────────────────────────────────────────────── */
const missing = menuIds.filter((id) => !statusKeys.includes(id));
test('B every brand menu item has a declared stage', missing.length === 0, `missing: ${missing.join(', ')}`);

const orphans = statusKeys.filter((id) => !menuIds.includes(id));
test('C no status entry names a view the menu does not have', orphans.length === 0, `orphans: ${orphans.join(', ')}`);

/* ── 3. the content of each entry ──────────────────────────────────────────── */
const badStage = statusEntries.filter((e) => {
  const m = e.body.match(/stage:\s*'([a-z_]+)'/);
  return !m || !stages.includes(m[1]);
});
test('D every entry uses a stage from the declared vocabulary', badStage.length === 0, badStage.map((e) => e.id).join(', '));

const nonLiveNoReason = statusEntries.filter((e) => {
  const m = e.body.match(/stage:\s*'([a-z_]+)'/);
  if (!m || m[1] === 'live') return false;
  return !/reason:\s*\n?\s*'[^']{15,}/.test(e.body);
});
test('E every non-live entry carries a plain-English reason', nonLiveNoReason.length === 0, nonLiveNoReason.map((e) => e.id).join(', '));

/* ── 4. the two surfaces must READ the owner (no bypass) ───────────────────── */
test('F the sidebar renders the status chip', /BrandViewStatusChip/.test(sidebar) && /brandViewStatusFor/.test(owner));
test('G the chip is scoped to BRAND sessions only (admin menu untouched)', /sessionTier === 'brand'\s*\?\s*\(?\s*<BrandViewStatusChip/.test(sidebar.replace(/\s+/g, ' ')));
test('H the workspace renders the banner from the same owner', /BrandViewStatusBanner/.test(workspace) && /viewId=\{resolvedViewId\}/.test(workspace));

/* ── 4b. THE OWNER'S RULE (2026-12-15): on the LIVE app only `live` views appear ── */
test('J the sidebar HIDES every non-live view on the live host',
  /isLiveEnvironment\(\)/.test(sidebar) && /brandViewStatusFor\(item\.id\)\?\.stage === 'live'/.test(sidebar));

const routes = readFileSync(join(ROOT, 'src/lib/runtime/productRoutes.ts'), 'utf8');
test('K the live-host brand landing view is a working view (Purchase Orders), never the sample dashboard',
  /export function productDefaultView/.test(routes) &&
    /environment === 'brand' && isLiveEnvironment\(\)\) return 'purchase_orders'/.test(routes) &&
    /: productDefaultView\(environment\)/.test(routes));

/* ── 5. brand tokens only in the new component ─────────────────────────────── */
const chip = readFileSync(join(ROOT, 'src/next/components/BrandViewStatus.tsx'), 'utf8');
const hexes = [...chip.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
const allowed = new Set(['#ff6a00']);
const badHex = hexes.filter((h) => !allowed.has(h));
test('I the chip/banner use brand-token colours only (#FF6A00 + zinc/black/white)', badHex.length === 0, badHex.join(', '));

console.log('');
console.log(`[brand-menu-status] ${checks - failures}/${checks} checks pass · ${menuIds.length} menu item(s) · ${statusKeys.length} declared stage(s)`);
if (failures === 0) console.log('BRAND_MENU_STATUS: PASS');
else {
  console.log(`BRAND_MENU_STATUS: FAIL (${failures} of ${checks})`);
  process.exitCode = 1;
}