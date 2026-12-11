#!/usr/bin/env node
/**
 * §P9 (2026-12-11) — GATE: the Shipping Portal rebrand, the carrier filter, and the
 * seeded demo data's prefix.
 *
 * WHY THIS EXISTS. Three separate defects of one family — a CARRIER reaching a place it
 * must not:
 *   1. FOUR brand-facing navigation labels read "DHL Express MyDHL+" while
 *      `validate-no-carrier-exposure` reported GREEN, because `src/components/layout/`
 *      was not in its scope — a FALSE GREEN. The labels now read "Shipping Portal".
 *   2. `CARRIER_FILTER_OPTIONS` was DECLARED and rendered NOWHERE, so the owner's
 *      carrier policy (DHL selectable, FedEx greyed until a key is entered, Palletline
 *      dormant) was invisible to the operator who must act on it.
 *   3. The seeded DEMO data carried a CARRIER prefix — `waybillNumber: 'DHL-…'` on the
 *      seeded bookings and `trackingNumber: 'DHL-…'` on the seeded demo shipments.
 *
 * WHAT IT PROVES.
 *   A. THE REBRAND: the sidebar is IN SCOPE for the carrier-exposure gate (so the
 *      false green cannot return), "Shipping Portal" stays the MULTI-CARRIER title, and
 *      the portal NAMES the operating carrier.
 *   B. THE CARRIER FILTER: declared in the owner AND rendered to every viewer, brands
 *      included (§CORRECTION 2026-12-12 — a brand SHOULD see which carrier ships its
 *      goods; a staff-only guard is now the defect).
 *   C. THE SEEDED DEMO DATA: no carrier prefix survives in the seeded bookings or the
 *      seeded demo tracking numbers, and the Mercenta reference is present. NOTE: this
 *      is the PLATFORM's own runtime seed; the DEPLOYED database seed rows are governed
 *      by the homepage repo's `supabase/migrations` and its `validate-seeded-demo-rows`.
 *   D. THE RUNTIME, EXECUTED (esbuild + node): the carrier policy resolves DHL
 *      active and selectable, FedEx pending and DISABLED in the filter, and Palletline
 *      dormant and ABSENT from the filter — while its code and card are KEPT.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

console.log('SHIPPING PORTAL REBRAND, CARRIER FILTER AND SEEDED DEMO DATA — measured\n');

/* ---------- A. THE REBRAND ---------- */
console.log('A. THE REBRAND — "Shipping Portal" IS THE MULTI-CARRIER TITLE, AND A CARRIER NAME IS ALLOWED');
const exposureGate = read('scripts/validate-no-carrier-exposure.mjs');
if (!/"src\/components\/layout\/"/.test(exposureGate)) {
  fail('the carrier-exposure gate must SCOPE the sidebar (src/components/layout/) — it was a FALSE GREEN without it');
} else pass('the carrier-exposure gate scopes the sidebar');
/* §CORRECTION (2026-12-12) — the gate must no longer BAN a carrier name. The owner
   corrected the rule: a brand SHOULD see which carrier ships its goods. If a carrier-name
   ban list reappears in the gate, the over-correction is back and this fails. */
if (/CARRIER_TOKENS|CARRIER_WORDS/.test(exposureGate)) {
  fail('the exposure gate still carries a CARRIER-NAME ban list — the over-correction has returned (owner correction 2026-12-12)');
} else pass('the exposure gate carries no carrier-name ban list');
const sidebar = read('src/components/layout/Sidebar.tsx');
/* ONLY THE LABEL VALUE IS TESTED. The first version tested the WHOLE line, so the nav
   item's own `id: 'dhl-hub'` matched the carrier pattern and the check failed on a
   label that reads "Shipping Portal" — a false positive in the gate itself. The
   identifier may name the feature; the LABEL is what a user reads. */
const navLabels = sidebar
  .split('\n')
  .filter((l) => /dhl[-_]hub/.test(l) && /label:\s*'/.test(l))
  .map((l) => (l.match(/label:\s*'([^']*)'/) ?? [])[1] ?? '');
if (navLabels.length === 0) fail('the sidebar nav labels could not be read — a check that finds nothing is a FAILURE');
else if (navLabels.some((l) => !/Shipping Portal/.test(l))) {
  fail('every shipping nav label must keep "Shipping Portal" as the multi-carrier title (found: ' + navLabels.join(' / ') + ')');
} else pass(navLabels.length + ' navigation labels keep "Shipping Portal" as the multi-carrier title');
const portal = read('src/next/screens/dhl/DhlMyDhlPortal.tsx');
if (!/Shipping Portal/.test(portal)) fail('the portal must be titled "Shipping Portal"');
else pass('the portal is titled "Shipping Portal"');
if (!/ACTIVE_CARRIER_IDS|carrierPolicyFor/.test(portal)) {
  fail('the portal must NAME the operating carrier from the ONE policy owner (owner correction 2026-12-12)');
} else pass('the portal names the operating carrier, read from the policy owner');
console.log('');

/* ---------- B. THE CARRIER FILTER ---------- */
console.log('B. THE CARRIER FILTER');
const policy = read('src/config/carrierPolicy.ts');
if (!/export const CARRIER_FILTER_OPTIONS/.test(policy)) fail('the filter must be declared in the carrier-policy owner');
else pass('the filter is declared in the carrier-policy owner');
const wizard = read('src/next/screens/dhl/DhlShipmentWizard.tsx');
if (!/CARRIER_FILTER_OPTIONS\.map/.test(wizard)) fail('the filter is declared but RENDERED NOWHERE — the defect this phase fixes');
else pass('the filter is RENDERED');
/* §CORRECTION (2026-12-12) — THE FILTER IS RE-ALLOWED FOR BRANDS. §P9 hid it behind a
   staff guard because the rule of that time said a brand must never see a carrier. The
   owner has corrected that: a brand SHOULD see which carrier ships its goods, so a
   staff-only guard is now the defect. */
const filterBlock = wizard.slice(Math.max(0, wizard.indexOf('CARRIER_FILTER_OPTIONS.map') - 900), wizard.indexOf('CARRIER_FILTER_OPTIONS.map'));
if (/isSuperAdmin\s*&&/.test(filterBlock)) {
  fail('the carrier filter must NOT be staff-only — a brand may see which carrier ships its goods (owner correction 2026-12-12)');
} else pass('the carrier filter is shown to brands as well as to staff');
if (!/DORMANT_CARRIER_IDS/.test(wizard)) fail('the filter must state which carriers are dormant (kept, not selectable)');
else pass('the filter states which carriers are dormant');
console.log('');

/* ---------- C. THE SEEDED DEMO DATA ---------- */
console.log('C. THE SEEDED DEMO DATA CARRIES NO CARRIER PREFIX');
const proxy = read('server/dhlApiProxy.ts');
const bootstrap = read('src/data/bootstrap.ts');
const carrierPrefixed = [];
for (const [name, src] of [['server/dhlApiProxy.ts', proxy], ['src/data/bootstrap.ts', bootstrap]]) {
  const re = /(waybillNumber|trackingNumber|tracking)\s*:\s*'([^']*)'/g;
  let m;
  while ((m = re.exec(src)) !== null) if (/^DHL/i.test(m[2])) carrierPrefixed.push(name + ' → ' + m[2]);
}
if (carrierPrefixed.length) {
  fail(carrierPrefixed.length + ' seeded demo record(s) still carry a carrier prefix: ' + carrierPrefixed.slice(0, 4).join(', '));
} else pass('no seeded booking or demo tracking number carries a carrier prefix');
if (!/waybillNumber: 'MER-/.test(proxy)) fail('the seeded bookings must carry the Mercenta waybill prefix');
else pass('the seeded bookings carry the Mercenta waybill prefix');
if (!/trackingNumber: ?'MER-/.test(bootstrap)) fail('the seeded demo tracking numbers must carry the Mercenta prefix');
else pass('the seeded demo tracking numbers carry the Mercenta prefix');
console.log('');

/* ---------- D. THE RUNTIME, EXECUTED ---------- */
console.log('D. THE RUNTIME, EXECUTED (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p9-filter-'));
const probe = `
import {
  CARRIER_POLICY, CARRIER_FILTER_OPTIONS, ACTIVE_CARRIER_IDS,
  DORMANT_CARRIER_IDS, WIRED_CARRIER_IDS, isCarrierActive,
} from '${ROOT}/src/config/carrierPolicy.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const eq = (a, b, m) => ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const byId = (id) => CARRIER_FILTER_OPTIONS.find((c) => c.id === id);

/* D1. DHL IS SELECTABLE — the filter offers it, enabled. */
const dhl = byId('dhl');
ok(dhl !== undefined, 'DHL is offered by the carrier filter');
eq(dhl.disabled, false, 'DHL is selectable');
eq(dhl.state, 'active', 'DHL is active');
eq(isCarrierActive('dhl'), true, 'the ONE may-this-be-booked answer says yes for DHL');
eq(dhl.label, 'DHL Express', 'the label comes from the owner');

/* D2. FEDEX IS GREYED — visible, disabled, awaiting a key. */
const fedex = byId('fedex');
ok(fedex !== undefined, 'FedEx is offered (visible) by the filter');
eq(fedex.disabled, true, 'FedEx is DISABLED until a key is entered');
eq(fedex.state, 'pending', 'FedEx is pending');
eq(isCarrierActive('fedex'), false, 'FedEx may not be booked yet');
ok(/GREYED OUT/.test(CARRIER_POLICY.find((c) => c.id === 'fedex').reason), 'the owner states the greyed-out rule');

/* D3. PALLETLINE IS DORMANT — absent from the filter, but KEPT. */
eq(byId('palletline'), undefined, 'Palletline is ABSENT from the carrier filter');
eq(DORMANT_CARRIER_IDS.includes('palletline'), true, 'Palletline is declared dormant');
eq(isCarrierActive('palletline'), false, 'Palletline may not be booked');
ok(WIRED_CARRIER_IDS.includes('palletline'), 'Palletline is still WIRED (its code and card are KEPT, not deleted)');
ok(CARRIER_POLICY.some((c) => c.id === 'palletline'), 'Palletline remains in the policy table');

/* D4. THE FILTER CANNOT DRIFT FROM THE POLICY. */
eq(CARRIER_FILTER_OPTIONS.length, CARRIER_POLICY.length - DORMANT_CARRIER_IDS.length, 'the filter is the policy minus the dormant carriers');
for (const c of CARRIER_FILTER_OPTIONS) {
  const p = CARRIER_POLICY.find((x) => x.id === c.id);
  eq(c.state, p.state, 'the filter state for ' + c.id + ' matches the policy');
  eq(c.label, p.label, 'the filter label for ' + c.id + ' matches the policy');
  eq(c.disabled, p.state !== 'active', 'the filter disables ' + c.id + ' unless it is active');
}
eq(ACTIVE_CARRIER_IDS.join(','), 'dhl', 'DHL is the only active carrier');

if (fails === 0) console.log('    the executed carrier policy resolved exactly as specified');
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the carrier policy resolved DHL live, FedEx greyed and Palletline dormant-but-kept (D1\u2013D4)');
  else fail('the executed carrier-policy probe FAILED (see PROBE FAIL lines above)');
}

console.log('');
console.log('SHIPPING_PORTAL_AND_CARRIER_FILTER: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);

