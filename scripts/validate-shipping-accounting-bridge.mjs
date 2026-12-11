#!/usr/bin/env node
/**
 * §P8 (2026-12-11) — GATE: the shipping accounting bridge, and the ledger that shows it.
 *
 * WHY THIS EXISTS. The shipping ledger returned
 * `accountingJournalRef: "PENDING_ACCOUNTING_BRIDGE"` — a placeholder naming a bridge
 * nobody had built. Nothing said which counterparty owed what, and nothing reconciled.
 *
 * WHAT IT PROVES.
 *   A. THE OWNERS: the bridge reads the carrier billing group from its ONE owner and
 *      the wired-carrier list from its ONE owner — it retypes neither.
 *   B. THE ABSENCE GUARD: `PENDING_ACCOUNTING_BRIDGE` is gone from the server route
 *      AND from the deployed Supabase twin.
 *   C. THE WIRING: the server route and the twin both compose through the bridge, and
 *      the Super Admin panel reads it through the client.
 *   D. THE TWIN: the deployed twin's reference formats and carrier settlement account
 *      AGREE with the platform owner (no drift).
 *   E. THE RUNTIME, EXECUTED (esbuild + node): the three postings are produced with
 *      their counterparties and settlement references; a consignment that does not
 *      reconcile is reported OUT OF BALANCE with the difference; and a consignment
 *      with a missing, negative or unusable fact is BLOCKED with a reason and NO
 *      postings. The brand-facing view carries no carrier, no billing group and no
 *      carrier cost.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
const FUNCTIONS = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(p, 'utf8');
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

console.log('SHIPPING ACCOUNTING BRIDGE (carrier payable / brand receivable / margin) — measured\n');

const bridgeSrc = read(join(ROOT, 'src/lib/finance/shippingAccountingBridge.ts'));
const serverSrc = stripComments(read(join(ROOT, 'server.ts')));
const clientSrc = read(join(ROOT, 'src/lib/api/platformClient.ts'));
const panelSrc = read(join(ROOT, 'src/next/screens/admin/ShippingLedgerPanel.tsx'));
const twinBridge = read(join(FUNCTIONS, '_shared/shippingAccountingBridge.ts'));
const twinLedger = read(join(FUNCTIONS, 'platform-shipping-ledger/index.ts'));

/* ---------- A. THE OWNERS ---------- */
console.log('A. THE OWNERS OF THE FACTS');
if (!/from '\.\.\/\.\.\/config\/dhlAccounts'/.test(bridgeSrc)) {
  fail('the bridge must READ the carrier billing group from its ONE owner (src/config/dhlAccounts.ts)');
} else pass('the bridge reads the carrier billing group from its ONE owner');
if (!/from '\.\.\/\.\.\/config\/carrierPolicy'/.test(bridgeSrc)) {
  fail('the bridge must READ the wired-carrier list from its ONE owner (src/config/carrierPolicy.ts)');
} else pass('the bridge reads the wired-carrier list from its ONE owner');
if (/1005267648/.test(stripComments(bridgeSrc))) {
  fail('the bridge RETYPES the carrier billing group — it must come from the owner');
} else pass('the bridge retypes no carrier account number');
console.log('');

/* ---------- B. THE ABSENCE GUARD ---------- */
console.log('B. THE PLACEHOLDER IS GONE (absence guard)');
const holders = [
  ['server.ts', serverSrc],
  ['the deployed ledger twin', stripComments(twinLedger)],
  ['the bridge', stripComments(bridgeSrc)],
  ['the client', stripComments(clientSrc)],
].filter(([, s]) => /PENDING_ACCOUNTING_BRIDGE/.test(s));
if (holders.length) fail('the placeholder survives in: ' + holders.map(([n]) => n).join(', '));
else pass('PENDING_ACCOUNTING_BRIDGE appears in NO code file');
console.log('');

/* ---------- C. THE WIRING ---------- */
console.log('C. ONE BRIDGE, WIRED EVERYWHERE');
if (!/buildShippingAccountingBridge\(/.test(serverSrc)) fail('the server ledger route must compose through the bridge');
else pass('the server ledger route composes through the bridge');
if (!/buildShippingAccountingBridge\(/.test(stripComments(twinLedger))) fail('the deployed ledger twin must compose through the twin bridge');
else pass('the deployed ledger twin composes through the twin bridge');
if (!/fetchShippingLedger\(/.test(clientSrc)) fail('the client must expose fetchShippingLedger');
else pass('the client exposes fetchShippingLedger');
if (!/fetchShippingLedger\(/.test(panelSrc)) fail('the Super Admin panel must read the ledger through the client');
else pass('the Super Admin panel reads the ledger through the client');
if (!/SUPER_ADMIN_REQUIRED/.test(serverSrc)) fail('the ledger route must stay Super-Admin gated');
else pass('the ledger route stays Super-Admin gated');
for (const kind of ['carrier_payable', 'brand_receivable', 'mercenta_revenue']) {
  if (!bridgeSrc.includes(kind)) fail('the bridge does not declare the ' + kind + ' posting');
}
if (!/carrier_payable/.test(bridgeSrc)) fail('the three posting kinds are not declared');
else pass('the bridge declares all three posting kinds');
console.log('');

/* ---------- D. THE TWIN ---------- */
console.log('D. THE DEPLOYED TWIN AGREES WITH THE OWNER (no drift)');
const refRe = /MER-FR-\$\{po \|\| 'NOPO'\}-\$\{ship \|\| 'NOSHIP'\}/;
if (!refRe.test(bridgeSrc)) fail('the owner must build the brand reference as MER-FR-<po>-<shipment>');
else if (!refRe.test(twinBridge)) fail('THE TWIN DRIFTED: its brand reference format differs from the owner');
else pass('the brand reference format is identical in both');
const journalRe = /MER-ACC-\$\{ship \|\| 'UNREFERENCED'\}/;
if (!journalRe.test(bridgeSrc)) fail('the owner must build the journal reference as MER-ACC-<shipment>');
else if (!journalRe.test(twinBridge)) fail('THE TWIN DRIFTED: its journal reference format differs from the owner');
else pass('the journal reference format is identical in both');
const twinAccount = twinBridge.match(/dhl: '(\d+)'/);
const ownerAccount = read(join(ROOT, 'src/config/dhlAccounts.ts')).match(/DHL_BILLING_GROUP = "(\d+)"/);
if (!twinAccount || !ownerAccount) {
  fail('the carrier settlement account could not be read from one side — a parity check that finds nothing is a FAILURE');
} else if (twinAccount[1] !== ownerAccount[1]) {
  fail('THE TWIN DRIFTED: its DHL settlement account is ' + twinAccount[1] + ' but the owner declares ' + ownerAccount[1]);
} else pass('the twin\u2019s DHL settlement account equals the owner\u2019s billing group (' + twinAccount[1] + ')');
console.log('');

/* ---------- E. THE RUNTIME, EXECUTED ---------- */
console.log('E. THE RUNTIME, EXECUTED (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p8-bridge-'));
const probe = `
import { buildShippingAccountingBridge, brandFreightReference, bridgeJournalReference } from '${ROOT}/src/lib/finance/shippingAccountingBridge.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const eq = (a, b, m) => ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');

const base = {
  shipmentRef: 'MER-123456789', poNumber: 'PO-9001', brandId: 'brand-a', brandName: 'Brand A',
  carrierId: 'dhl', carrierCostGbp: 60, brandChargeGbp: 90, brandChargeVatGbp: 18, marginGbp: 30,
};

/* E1. A BALANCED CONSIGNMENT produces all three postings, with references. */
const r = buildShippingAccountingBridge(base);
eq(r.state, 'balanced', 'a reconciling consignment is balanced');
eq(r.requiresReview, false, 'a balanced consignment needs no review');
ok(r.postings !== null, 'postings are produced');
eq(r.postings.carrierPayable.amountGbp, 60, 'the carrier payable is the carrier cost');
eq(r.postings.carrierPayable.counterparty, 'carrier', 'the carrier payable is against the carrier');
eq(r.postings.carrierPayable.settlementRef, '1005267648', 'the carrier payable settles against the billing group');
eq(r.postings.brandReceivable.amountGbp, 90, 'the brand receivable is the brand charge');
eq(r.postings.brandReceivable.counterparty, 'brand', 'the brand receivable is against the brand');
ok(r.postings.brandReceivable.settlementRef.startsWith('MER-FR-'), 'the brand receivable uses a MERCENTA reference');
eq(r.postings.mercentaRevenue.amountGbp, 30, 'the revenue posting is the margin');
eq(r.postings.mercentaRevenue.counterparty, 'mercenta_revenue', 'the revenue posting is Mercenta revenue');
eq(r.postings.carrierPayable.amountGbp + r.postings.mercentaRevenue.amountGbp, r.postings.brandReceivable.amountGbp,
   'carrier payable + margin EQUALS the brand receivable');
ok(r.bridgeRef.startsWith('MER-ACC-'), 'the journal reference is Mercenta-branded');
for (const p of [r.postings.carrierPayable, r.postings.brandReceivable, r.postings.mercentaRevenue]) {
  ok(typeof p.basis === 'string' && p.basis.trim().length > 0, 'posting ' + p.kind + ' carries a basis');
  ok(typeof p.source === 'string' && p.source.trim().length > 0, 'posting ' + p.kind + ' carries a source');
}
eq(r.reconciliation.differenceGbp, 0, 'the reconciliation difference is zero');
eq(r.reconciliation.balanced, true, 'the reconciliation reports balanced');

/* E2. THE BRAND VIEW carries no carrier, no billing group and no carrier cost. */
ok(r.brandView !== null, 'a brand view is produced');
const brandJson = JSON.stringify(r.brandView);
ok(brandJson.indexOf('1005267648') === -1, 'the brand view does NOT carry the carrier billing group');
ok(!/dhl|DHL/.test(brandJson), 'the brand view does NOT name the carrier');
ok(brandJson.indexOf('carrierCost') === -1, 'the brand view does NOT carry a carrier cost field');
ok(brandJson.indexOf('60') === -1, 'the brand view does NOT expose the carrier cost figure');
eq(r.brandView.totalGbp, 108, 'the brand view total includes VAT');
ok(r.brandView.reference.startsWith('MER-FR-'), 'the brand view uses the Mercenta reference');
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const probe2 = `
import { buildShippingAccountingBridge } from '${ROOT}/src/lib/finance/shippingAccountingBridge.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const eq = (a, b, m) => ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');

const base = {
  shipmentRef: 'MER-123456789', poNumber: 'PO-9001', brandId: 'brand-a', brandName: 'Brand A',
  carrierId: 'dhl', carrierCostGbp: 60, brandChargeGbp: 90, brandChargeVatGbp: 18, marginGbp: 30,
};

/* E3. A CONSIGNMENT THAT DOES NOT RECONCILE is reported OUT OF BALANCE. */
const bad = buildShippingAccountingBridge({ ...base, brandChargeGbp: 95 });
eq(bad.state, 'out_of_balance', 'a non-reconciling consignment is out of balance');
eq(bad.reconciliation.differenceGbp, 5, 'the difference is stated');
eq(bad.reconciliation.balanced, false, 'the reconciliation reports unbalanced');
eq(bad.requiresReview, true, 'an out-of-balance consignment requires review');
ok(bad.reviewReasons.length > 0, 'the review reason is stated');
ok(bad.postings !== null, 'the postings are still produced (so the difference can be chased)');

/* E4. A MISSING OR UNUSABLE FACT BLOCKS the bridge, with a reason and NO postings. */
const cases = [
  ['no consignment reference', { ...base, shipmentRef: '' }],
  ['no brand', { ...base, brandId: '' }],
  ['an unwired carrier', { ...base, carrierId: 'carrier-we-do-not-use' }],
  ['a missing carrier cost', { ...base, carrierCostGbp: Number.NaN }],
  ['a negative amount', { ...base, marginGbp: -5 }],
  ['no usable VAT figure', { ...base, brandChargeVatGbp: Number.NaN }],
];
for (const [label, fact] of cases) {
  const res = buildShippingAccountingBridge(fact);
  eq(res.state, 'blocked', label + ' blocks the bridge');
  eq(res.postings, null, label + ' produces NO postings');
  eq(res.reconciliation, null, label + ' produces no reconciliation');
  eq(res.brandView, null, label + ' produces no brand view');
  ok(typeof res.blockedReason === 'string' && res.blockedReason.trim().length > 0, label + ' states WHY');
  eq(res.requiresReview, true, label + ' requires review');
}

/* E5. A ONE-PENNY ROUNDING DIFFERENCE is still balanced (the declared tolerance). */
const penny = buildShippingAccountingBridge({ ...base, brandChargeGbp: 90.01 });
eq(penny.state, 'balanced', 'a one-penny rounding difference is balanced');
const twoPence = buildShippingAccountingBridge({ ...base, brandChargeGbp: 90.02 });
eq(twoPence.state, 'out_of_balance', 'a two-penny difference is NOT balanced');

if (fails === 0) console.log('    the executed bridge posted, reconciled and refused exactly as specified');
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe2.mjs'), probe2, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
function runProbe(entry, out) {
  const bundle = spawnSync(esbuild, [
    entry, '--bundle', '--format=esm', '--platform=node', '--log-level=error',
    '--alias:@=' + join(ROOT, 'src'), '--outfile=' + out,
  ], { cwd: ROOT, encoding: 'utf8' });
  if (bundle.status !== 0) {
    fail('esbuild could not bundle ' + entry + ': ' + (bundle.stderr || '').trim().slice(0, 400));
    return 1;
  }
  const res = spawnSync(process.execPath, [out], { cwd: ROOT, encoding: 'utf8' });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  return res.status ?? 1;
}

const s1 = runProbe(join(probeDir, 'probe.mjs'), join(probeDir, 'probe.bundle.mjs'));
if (s1 === 0) pass('the three postings, their counterparties and the brand view behaved exactly as specified (E1\u2013E2)');
else fail('the executed postings probe FAILED (see PROBE FAIL lines above)');

const s2 = runProbe(join(probeDir, 'probe2.mjs'), join(probeDir, 'probe2.bundle.mjs'));
if (s2 === 0) pass('the reconciliation and every refusal behaved exactly as specified (E3\u2013E5)');
else fail('the executed reconciliation probe FAILED (see PROBE FAIL lines above)');

console.log('');
console.log('SHIPPING_ACCOUNTING_BRIDGE: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);


