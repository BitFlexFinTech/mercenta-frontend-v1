#!/usr/bin/env node
/**
 * §P11(c) (2026-12-12) — GATE: THE SHIPPING MONEY HAS ONE AUTHOR AND ONE BRIDGE.
 *
 * WHY THIS EXISTS. The demo shipping-margin ledger used to invent its money with
 * two HAND-TYPED rates (`value * 0.055` carrier cost, `value * 0.07` brand
 * billed) and the revenue-by-stream summary re-derived the margin a third time,
 * while the server's commission panel showed a hardcoded total of 412.8 and a
 * seeded count of 2. Four money figures, four authors, and the 7% contradicted
 * the owner's own decision D2 (15%). The owner's decision (2026-12-12, P11 step 3)
 * was: route every money posting through the ONE shipping accounting bridge and
 * replace the hardcoded figures with engine calculations.
 *
 * THE THREE SECTIONS.
 *   A. EXECUTED (esbuild + node): the REAL modules are bundled and RUN, so the
 *      behaviour is measured rather than described — a consignment becomes a
 *      ledger row through the bridge and reconciles; the margin is the declared
 *      Freight Rate's arithmetic and NOT the removed 5.5%/7% of a value; a
 *      carrier the platform is not wired for is REFUSED; EVERY demo ledger row is
 *      REPRODUCED by the ONE owner; and the server's commission total and count
 *      are the sum and count of the real ledger, not literals.
 *   B. DISCOVERED (comments stripped): the removed literals (412.8, the 8.50 flat
 *      fee, 0.055, 0.07) and the removed builder appear NOWHERE live.
 *   C. DISCOVERED: the ONE builder is the only writer of a ledger row, the summary
 *      reads the bridge's margin, and the server never ASSIGNS a commission total.
 *
 * PROVE IT CAN FAIL: plant `value * 0.07` back into the demo seed loop (this gate
 * must FAIL), then restore the file byte-identical.
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

/** A comment is not a definition — the §Phase records that QUOTE the old rates are not live. */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

console.log('SHIPPING MONEY — ONE AUTHOR, ONE BRIDGE (executed, then discovered)\n');
/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL MODULES ARE BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p11c-shipping-'));
const probe = `
const owner = await import('${join(ROOT, 'src/lib/shipping/shippingCommercials.ts')}');
const store = await import('${join(ROOT, 'src/data/demoStore.ts')}');
const demoData = await import('${join(ROOT, 'src/data/demoData.ts')}');
const terms = (await import('${join(ROOT, 'src/config/shippingCommercial.ts')}')).SHIPPING_COMMERCIAL_TERMS;
const proxy = await import('${join(ROOT, 'server/dhlApiProxy.ts')}');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('    PROBE FAIL: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const round2 = (n) => Math.round(n * 100) / 100;

/* 1. A CONSIGNMENT BECOMES A LEDGER ROW THROUGH THE BRIDGE, AND IT RECONCILES. */
const listCost = owner.carrierListCost({ carrier: 'dhl', totalWeightKg: 120, totalCbm: 2, cartonCount: 10 });
ok(listCost > 0, 'the carrier list cost is a real figure');
const built = owner.shippingMarginFromCarrierListCost({
  shipmentId: 'probe-1', brandId: 'probe-brand', brandName: 'Probe Brand',
  carrier: 'dhl', lane: 'international', poNumber: 'PO-PROBE', carrierListCost: listCost,
});
ok(built !== null, 'the ONE builder produced a ledger row');
const m = built.margin;
eq(m.mercentaMarginGbp, built.bridge.postings.mercentaRevenue.amountGbp, 'the row margin IS the bridge revenue posting');
eq(m.carrierCostPrice, built.bridge.postings.carrierPayable.amountGbp, 'the row carrier cost IS the bridge carrier payable');
eq(m.brandBilledPrice, built.bridge.postings.brandReceivable.amountGbp, 'the row brand charge IS the bridge brand receivable');
ok(Math.abs(round2(m.carrierCostPrice + m.mercentaMarginGbp) - m.brandBilledPrice) <= 0.01,
  'the row reconciles: carrier payable + margin = brand receivable');

/* 2. THE MARGIN IS THE DECLARED FREIGHT RATE'S ARITHMETIC — not a hand-typed rate. */
const invoice = round2(listCost - round2(listCost * terms.negotiatedDiscountPct.dhl));
eq(m.mercentaMarginGbp, round2(invoice * terms.markUpPct.dhl),
  'the margin is the DECLARED Freight Rate applied to the carrier invoice cost');
ok(m.mercentaMarginGbp !== round2(listCost * 0.07), 'the margin is NOT 7% of the list cost (the removed hand-typed rate)');
ok(m.carrierCostPrice !== round2(listCost * 0.055), 'the carrier cost is NOT 5.5% of the list cost (the removed hand-typed rate)');

/* 3. A CONSIGNMENT THE BRIDGE CANNOT POST IS REFUSED — no row, never a partial one. */
ok(owner.shippingMarginFromCarrierListCost({ shipmentId: 'probe-2', brandId: 'b', brandName: 'B', carrier: 'carrier-x', lane: 'international', carrierListCost: 100 }) === null,
  'a carrier the platform is not wired for produces NO row');
ok(owner.shippingMarginFromCarrierListCost({ shipmentId: '', brandId: 'b', brandName: 'B', carrier: 'dhl', lane: 'international', carrierListCost: 100 }) === null,
  'a consignment with no reference produces NO row');

/* 4. EVERY DEMO LEDGER ROW IS REPRODUCED BY THE ONE OWNER. */
const rows = store.demoShippingMargins;
ok(rows.length > 0, 'the demo shipping-margin ledger has rows');
let reproduced = 0;
for (const row of rows) {
  const shipment = store.demoShipments.find((s) => s.id === row.shipmentId);
  const po = shipment ? store.demoPurchaseOrders.find((p) => p.poNumber === shipment.poNumber) : null;
  if (!shipment || !po) continue;
  const freight = demoData.freightInputForPo(po);
  const rebuilt = owner.shippingMarginFromCarrierListCost({
    shipmentId: shipment.id, brandId: shipment.brandId, brandName: 'x',
    carrier: shipment.carrier, lane: owner.laneForCarrier(shipment.carrier),
    poNumber: shipment.poNumber,
    carrierListCost: owner.carrierListCost({
      carrier: shipment.carrier, totalWeightKg: freight.totalWeightKg,
      totalCbm: freight.totalCbm, cartonCount: freight.cartonCount,
    }),
  });
  ok(rebuilt !== null, 'the demo row for ' + row.shipmentId + ' is reproducible by the owner');
  if (rebuilt) {
    eq(row.carrierCostPrice, rebuilt.margin.carrierCostPrice, 'the demo carrier cost for ' + row.shipmentId + ' is the owner figure');
    eq(row.brandBilledPrice, rebuilt.margin.brandBilledPrice, 'the demo brand charge for ' + row.shipmentId + ' is the owner figure');
    eq(row.mercentaMarginGbp, rebuilt.margin.mercentaMarginGbp, 'the demo margin for ' + row.shipmentId + ' is the owner figure');
    reproduced += 1;
  }
}
eq(reproduced, rows.length, 'EVERY demo ledger row is reproduced by the ONE owner (' + reproduced + '/' + rows.length + ')');

/* 5. THE LEDGER IS NOT THE OLD HAND-TYPED ARITHMETIC. */
const oldTotal = round2(store.demoShipments.reduce((s, x) => s + x.value * 0.055, 0));
const newTotal = round2(rows.reduce((s, x) => s + x.carrierCostPrice, 0));
ok(Math.abs(oldTotal - newTotal) > 0.01, 'the ledger carrier-cost total is NOT the removed 5.5%-of-value arithmetic');

/* 6. THE COMMISSION TOTALS ARE DERIVED FROM THE LEDGER. */
const commission = proxy.dhlProxy.getCommissionConfig();
const ledgerSum = round2(proxy.dhlProxy.bookedShipments.reduce((s, x) => s + x.mercentaCommissionGbp, 0));
const ledgerCount = proxy.dhlProxy.bookedShipments.filter((x) => x.mercentaCommissionGbp > 0).length;
eq(commission.totalCommissionRevenueGbp, ledgerSum, 'the commission total IS the sum of the booked-shipments ledger');
eq(commission.shipmentsCommissioned, ledgerCount, 'the shipments-commissioned count IS the count in that ledger');
ok(commission.totalCommissionRevenueGbp !== 412.8, 'the total is NOT the removed literal 412.8');
eq(commission.flatFeeGbp, 0, 'the flat fee is 0 - the unexplained 8.50 was removed');
eq(proxy.dhlProxy.getCommissionConfig().totalCommissionRevenueGbp, commission.totalCommissionRevenueGbp,
  'the total is STABLE across reads (computed, never accumulated)');

console.log('    the shipping money has ONE author' + (fails ? ' (' + fails + ' PROBE FAIL(s))' : ''));
process.exit(fails === 0 ? 0 : 1);
`;

writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');
/* `server/dhlApiProxy.ts` imports 'dotenv/config' for its side effect. The probe
   does not need it, and bundling it pulls a CommonJS `require('fs')` into an ESM
   bundle — so it is aliased to an empty module. Nothing about the shipping money
   depends on the environment file. */
writeFileSync(join(probeDir, 'noop.mjs'), 'export {};\n', 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--alias:dotenv/config=' + join(probeDir, 'noop.mjs'),
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the shipping-money probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: one author, one bridge');
  else fail('the executed shipping-money probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. THE REMOVED THINGS ARE GONE ---------- */
console.log('B. THE REMOVED LITERALS AND THE REMOVED BUILDER ARE GONE (comments stripped)');
const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'server'))];
if (files.length < 200) {
  fail('only ' + files.length + ' source files were discovered — a check that finds (almost) nothing is a FAILURE, not a pass');
}
const sources = new Map(files.map((f) => [f, stripComments(read(f))]));

const REMOVED = [
  { what: 'the hardcoded commission total 412.8', re: /412\.8/ },
  { what: 'the 8.50 flat fee', re: /flatFeeGbp\s*:\s*8\.5/ },
  /* The two hand-typed seed rates are scoped to the file they lived in: `0.055`
     and `0.07` are ordinary numbers that legitimately appear elsewhere (an image
     scale, a scenario weight), so a tree-wide search would be a false positive. */
  { what: 'the hand-typed 5.5% seed rate', re: /0\.055/, only: ['src/data/demoStore.ts'] },
  { what: 'the hand-typed 7% seed rate', re: /\*\s*0\.07/, only: ['src/data/demoStore.ts'] },
  { what: 'the removed builder buildShippingMargin', re: /buildShippingMargin/ },
  { what: 'the seeded commission count literal', re: /shipmentsCommissioned\s*[:=]\s*2\b/ },
];
for (const rule of REMOVED) {
  const scope = rule.only
    ? [...sources].filter(([f]) => rule.only.includes(f))
    : [...sources];
  if (scope.length === 0) {
    fail(rule.what + ': the file(s) it must be absent from could not be found — a check that finds nothing is a FAILURE');
    continue;
  }
  const hits = scope.filter(([, s]) => rule.re.test(s)).map(([f]) => f);
  if (hits.length) fail(rule.what + ' is LIVE again in: ' + hits.join(', ') + ' — the second author is back');
  else pass(rule.what + ' appears nowhere outside a comment');
}
console.log('');

/* ---------- C. THE ONE WRITER, AND THE READERS THAT DELEGATE ---------- */
console.log('C. THE ONE WRITER, AND THE READERS THAT DELEGATE TO IT');
const store = sources.get('src/data/demoStore.ts') ?? '';
const summary = sources.get('src/lib/costs/costSummary.ts') ?? '';
const proxySrc = sources.get('server/dhlApiProxy.ts') ?? '';
const ownerSrc = sources.get('src/lib/shipping/shippingCommercials.ts') ?? '';
const pairs = [
  ['the ONE builder exists in the shipping owner', /export function shippingMarginFromCarrierListCost/.test(ownerSrc)],
  ["the demo ledger seed writes the ONE builder's row", /demoShippingMargins\.push\(row\.margin\)/.test(store)],
  ['the demo seed no longer builds its own row object', !/demoShippingMargins\.push\(\{/.test(store)],
  ['the revenue summary reads the bridge margin', /m\.mercentaMarginGbp/.test(summary)],
  ['the revenue summary no longer re-derives the margin', !/m\.brandBilledPrice\s*-\s*m\.carrierCostPrice/.test(summary)],
  ['the server never ASSIGNS the commission total', !/commissionConfig\.totalCommissionRevenueGbp\s*=/.test(proxySrc)],
  ['the server never ACCUMULATES the commission count', !/commissionConfig\.shipmentsCommissioned\s*\+=/.test(proxySrc)],
  ['the server DERIVES both totals in getCommissionConfig', /getCommissionConfig\(\)\s*:\s*DhlCommissionConfig/.test(proxySrc)],
];
for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }

console.log('');
console.log('SHIPPING_MONEY_SSOT: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
if (failures > 0) process.exit(1);

