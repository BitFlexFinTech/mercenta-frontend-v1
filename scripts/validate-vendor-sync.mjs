#!/usr/bin/env node
/**
 * §R51b — GATE: THE VENDOR (1P) FEED SYNC HAS ONE OWNER, ROUTES BY THE CANONICAL ROUTER,
 *          WRITES THROUGH THE ONE PORT, AND FAILS CLOSED.
 *
 * The sync fills the brand portal's data, so it must never file an order against a guessed
 * brand, never report a partial pull as complete, never make a live call without credentials,
 * and never let a simulated row be read as a live outcome. A screen cannot be trusted with
 * that — so it is MEASURED here against the REAL owner.
 *
 * A. EXECUTED (esbuild + node): the REAL `src/lib/vendor/vendorSync.ts` is bundled and RUN
 *    against a DURABLE adapter injected through the existing persistence port: a routable
 *    order is written (order + lines) under ITS BRAND tenant; an unroutable order is REFUSED
 *    and not written; a pull that refused anything is `partial`; replaying is IDEMPOTENT; a
 *    refused/throwing read FAILS CLOSED; a mock read carrying a live-claiming row FAILS CLOSED.
 * B. DISCOVERED: the module exports the ONE owner; it REUSES the canonical router
 *    (`routeChannelPurchaseOrder`) rather than re-deriving a tenant; it writes through the
 *    existing port; it stamps `simulated`; and the port declares the four vendor tables with a
 *    write method on BOTH adapters.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. A missing file exits NON-ZERO.
 * PROVE IT CAN FAIL: hardcode a brandId instead of calling `routeChannelPurchaseOrder` → the
 * "reuses the canonical router" check FAILS; or make `finish` always say `ok` → the `partial`
 * assertion FAILS. Restore byte-identical after.
 */
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, p));

const OWNER = 'src/lib/vendor/vendorSync.ts';
const TYPES = 'src/lib/vendor/vendorTypes.ts';
const PORT = 'src/data/domainRepository.ts';

console.log('VENDOR SYNC (R51b) — ONE OWNER, CANONICAL ROUTING, ONE PORT, FAIL CLOSED\n');

const missing = [OWNER, TYPES, PORT].filter((f) => !exists(f));
if (missing.length) {
  fail('a file this gate must read is ABSENT — a check that finds nothing is a FAILURE: ' + missing.join(', '));
  console.log('\nVENDOR_SYNC_FAIL');
  process.exit(1);
}

console.log('A. THE REAL OWNER IS BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'r51b-'));
const probe = `
const repo = await import(${JSON.stringify(join(ROOT, PORT))});
const sync = await import(${JSON.stringify(join(ROOT, OWNER))});
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
class FakeDurable {
  backend = 'supabase'; durable = true;
  runs = new Map(); pos = new Map(); lines = new Map();
  async persistVendorSyncRun(run, t) { this.runs.set(run.id, { ...run, tenant_id: t }); return { ok: true, backend: 'supabase', durable: true, table: 'vendor_sync_runs', id: run.id }; }
  async persistVendorPurchaseOrder(po, t) { this.pos.set(po.id, { ...po, tenant_id: t }); return { ok: true, backend: 'supabase', durable: true, table: 'vendor_purchase_orders', id: po.id }; }
  async persistVendorPoLine(l, t) { this.lines.set(l.id, { ...l, tenant_id: t }); return { ok: true, backend: 'supabase', durable: true, table: 'vendor_po_lines', id: l.id }; }
  async flush() {}
}
const durable = new FakeDurable();
repo.setDomainRepository(durable);
const readerOf = (result) => ({ async fetchPurchaseOrders() { return result; } });
const catalogue = [{ sku: 'SKU-A', brandId: 'brand-test-pecans' }];
const NOW = new Date('2026-12-14T00:00:00.000Z');
const ROUTABLE = { purchaseOrderId: 'MOCK-PO-1', poValue: 200, orderDate: '2026-12-01', shipToPartyId: 'FC1', lines: [{ vendorSku: 'SKU-A', quantity: 10, unitPrice: 20 }], simulated: true };
const UNROUTABLE = { purchaseOrderId: 'MOCK-PO-2', poValue: 5, orderDate: '2026-12-01', shipToPartyId: 'FC1', lines: [{ vendorSku: 'SKU-ZZZ', quantity: 1, unitPrice: 5 }], simulated: true };
const BOTH = { ok: true, purchaseOrders: [ROUTABLE, UNROUTABLE] };
const r1 = await sync.runVendorSync({ reader: readerOf(BOTH), catalogue, mode: 'mock', runId: 'run-1', now: NOW });
ok(r1.ok === true, 'the pull completed');
ok(r1.polled === 2 && r1.written === 1 && r1.refused === 1, 'polled 2 / wrote 1 / refused 1 — got ' + JSON.stringify({ p: r1.polled, w: r1.written, r: r1.refused }));
ok(r1.run.status === 'partial', 'a pull that refused an order is PARTIAL — got ' + r1.run.status);
ok(durable.pos.has('vpo-MOCK-PO-1'), 'the routable order was WRITTEN under its canonical id');
ok(durable.lines.has('vpol-MOCK-PO-1-0'), 'its line was written too');
ok(!durable.pos.has('vpo-MOCK-PO-2'), 'the UNROUTABLE order was NOT written (fail-closed)');
ok(durable.pos.get('vpo-MOCK-PO-1').tenant_id === 'brand-test-pecans', 'scoped to the DERIVED brand tenant');
ok(durable.runs.get('run-1').tenant_id === 'mercenta-ops', 'the run log belongs to Mercenta operations');
await sync.runVendorSync({ reader: readerOf(BOTH), catalogue, mode: 'mock', runId: 'run-1', now: NOW });
ok(durable.pos.size === 1 && durable.lines.size === 1, 'replaying is IDEMPOTENT — pos=' + durable.pos.size + ' lines=' + durable.lines.size);
const r3 = await sync.runVendorSync({ reader: readerOf({ ok: false, error: 'SPAPI_REFUSED' }), catalogue, mode: 'mock', runId: 'run-3', now: NOW });
ok(r3.ok === false && r3.run.status === 'failed', 'a refused read FAILS CLOSED');
const r4 = await sync.runVendorSync({ reader: { async fetchPurchaseOrders() { throw new Error('boom'); } }, catalogue, mode: 'mock', runId: 'run-4', now: NOW });
ok(r4.ok === false && r4.run.status === 'failed' && String(r4.error).includes('VENDOR_SYNC_READ_FAILED'), 'a throwing read FAILS CLOSED');
const r5 = await sync.runVendorSync({ reader: readerOf({ ok: true, purchaseOrders: [{ ...ROUTABLE, simulated: false }] }), catalogue, mode: 'mock', runId: 'run-5', now: NOW });
ok(r5.ok === false && String(r5.error).includes('VENDOR_SYNC_PROVENANCE_MISMATCH'), 'a mock read carrying a live-claiming row FAILS CLOSED');
const r6 = await sync.runVendorSync({ reader: readerOf({ ok: true, purchaseOrders: [ROUTABLE] }), catalogue, mode: 'mock', runId: 'run-6', now: NOW });
ok(r6.ok === true && r6.run.status === 'ok' && r6.refused === 0, 'a clean pull is ok with zero refusals');
console.log('    executed probe: ' + (fails === 0 ? 'all assertions held' : fails + ' FAILED'));
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');
writeFileSync(join(probeDir, 'noop.mjs'), 'export {};\n', 'utf8');
const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'),
  '--alias:dotenv/config=' + join(probeDir, 'noop.mjs'),
  '--define:import.meta.env={}',
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the vendor-sync probe: ' + (bundle.stderr || '').trim().slice(0, 500));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: route → write → partial → idempotent → fail-closed');
  else fail('the executed vendor-sync probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. ONE OWNER, CANONICAL ROUTING, ONE PORT ---------- */
console.log('B. THE OWNER REUSES THE CANONICAL ROUTER AND WRITES THROUGH THE ONE PORT');
const owner = read(OWNER);
const port = read(PORT);
const pairs = [
  ['the vendor module EXPORTS the ONE sync owner', /export async function runVendorSync\(/.test(owner)],
  ['it REUSES the canonical router (no second tenant derivation)', /routeChannelPurchaseOrder\(/.test(owner) && /from'@\/lib\/commerce\/channelPurchaseOrderIngestion'|from '@\/lib\/commerce\/channelPurchaseOrderIngestion'/.test(owner)],
  ['it does NOT re-implement catalogue matching (no duplicate routing)', !/\.sku\.toLowerCase\(\)/.test(owner)],
  ['it writes through the EXISTING persistence port (no second store)', /getDomainRepository\(\)/.test(owner)],
  ['it stamps `simulated` on every row it builds', (owner.match(/simulated:/g) ?? []).length >= 3],
  ['it FAILS CLOSED with a stated code (never free text)', /VENDOR_SYNC_READ_FAILED/.test(owner) && /VENDOR_SYNC_WRITE_FAILED/.test(owner)],
  ['the port REGISTERS the four vendor tables', /vendorSyncRuns:'vendor_sync_runs'/.test(port) && /vendorPurchaseOrders:'vendor_purchase_orders'/.test(port) && /vendorPoLines:'vendor_po_lines'/.test(port) && /vendorShipments:'vendor_shipments'/.test(port)],
  ['BOTH adapters implement every vendor write (interface + memory + supabase)', ['persistVendorSyncRun', 'persistVendorPurchaseOrder', 'persistVendorPoLine', 'persistVendorShipment'].every((m) => (port.match(new RegExp(m + '\\(', 'g')) ?? []).length >= 3)],
];
for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }

console.log('');
if (failures === 0) console.log('VENDOR_SYNC_PASS');
else console.log('VENDOR_SYNC_FAIL — ' + failures + ' failure(s)');
process.exit(failures === 0 ? 0 : 1);
