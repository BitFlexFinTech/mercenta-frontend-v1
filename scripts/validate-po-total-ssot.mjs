#!/usr/bin/env node
/**
 * §P11(a) (2026-12-12) — GATE: A PURCHASE ORDER'S TOTAL HAS ONE OWNER.
 *
 * WHY THIS EXISTS. "A purchase order's value in GBP" was declared under THREE field
 * names (`poValue`, `poValueGbp`, `partnerPayoutValueGbp`) across TWO stores, and
 * the two seeded PO blocks each DERIVED the total with their own inline
 * `items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)`. One money figure, four
 * homes. The owner's decision (2026-12-12, P11 step 4) is: adapter first, then
 * readers a group at a time, with the tree never broken between commits.
 *
 * THE TWO SECTIONS.
 *   A. EXECUTED (esbuild + node): the REAL owner module and the REAL canonical seed
 *      are bundled and RUN, so the behaviour is measured rather than described —
 *      EVERY seeded PO's stored total is reproduced by the ONE derivation, no total
 *      is missing or non-finite, the ONE reader agrees with the canonical field, the
 *      canonical field name WINS over a retired alias, and a record with no value
 *      reads as `undefined` (never 0).
 *   B. DISCOVERED (comments stripped): the two inline derivations are GONE from the
 *      canonical seed, the seed imports the ONE owner, and the canonical field name
 *      and the retired aliases are declared in exactly ONE place.
 *
 * PROVE IT CAN FAIL: make the owner return a wrong number (plant `return 0;` into
 * `purchaseOrderValueGbp`), run this gate (it must FAIL, naming the PO), then
 * restore the file byte-identical.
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

/** A comment is not a definition — the §Phase records that QUOTE the old reduce are not live. */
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

console.log('PO TOTAL — ONE OWNER (executed, then discovered)\n');

/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL OWNER AND THE REAL SEED ARE BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p11a-po-total-'));
const probe = `
const owner = await import('${join(ROOT, 'src/config/purchaseOrderValue.ts')}');
const demoData = await import('${join(ROOT, 'src/data/demoData.ts')}');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('    PROBE FAIL: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');

const pos = demoData.DEMO_PURCHASE_ORDERS;
ok(Array.isArray(pos) && pos.length > 0, 'the canonical seeded PO set is non-empty (' + (pos ? pos.length : 'none') + ' rows)');

/* THE DERIVATION IS CHECKED AGAINST AN INDEPENDENT ORACLE — plain arithmetic the
   owner does not perform — so a BROKEN owner is caught even though the seed and the
   probe both call it. (A check that only compares the owner with itself cannot fail.) */
const round2 = (n) => Math.round(n * 100) / 100;
eq(owner.purchaseOrderValueGbp([{ quantity: 2, unitPrice: 10 }, { quantity: 3, unitPrice: 5 }]), 35,
  'the derivation IS the arithmetic (2 × 10 + 3 × 5 = 35)');
eq(owner.purchaseOrderValueGbp([]), 0, 'an order with no lines totals 0');

let reproduced = 0;
for (const po of pos) {
  const expected = round2(po.lineItems.reduce((s, l) => s + l.quantity * l.unitPrice, 0));
  eq(po.poValue, expected, 'the stored total for ' + po.poNumber + ' IS the line arithmetic');
  eq(owner.purchaseOrderValueGbp(po.lineItems), expected, 'the ONE owner reproduces ' + po.poNumber);
  ok(typeof po.poValue === 'number' && Number.isFinite(po.poValue) && po.poValue > 0,
    po.poNumber + ' carries a real, positive total');
  eq(owner.readPurchaseOrderValueGbp(po), po.poValue, 'the ONE reader agrees for ' + po.poNumber);
  reproduced += 1;
}
eq(reproduced, pos.length, 'EVERY seeded PO total is verified against the oracle (' + reproduced + '/' + pos.length + ')');

/* The canonical field name WINS over a retired alias, and an absent value is NOT 0. */
eq(owner.readPurchaseOrderValueGbp({ poValue: 5, poValueGbp: 9, partnerPayoutValueGbp: 12 }), 5,
  'the canonical field name WINS over the retired aliases');
eq(owner.readPurchaseOrderValueGbp({}), undefined, 'a record with no value reads as undefined, never 0');
eq(owner.PO_VALUE_FIELD_NAME, 'poValue', 'the canonical field name is what the owner declares');

console.log('    the PO total has ONE owner' + (fails ? ' (' + fails + ' PROBE FAIL(s))' : ''));
process.exit(fails === 0 ? 0 : 1);
`;

writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'),
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the PO-total probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: every seeded total is the ONE derivation');
  else fail('the executed PO-total probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. THE ONE OWNER, AND THE REMOVED INLINE DERIVATION ---------- */
console.log('B. THE ONE OWNER, AND THE INLINE DERIVATIONS THAT ARE GONE (comments stripped)');
const files = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'server'))];
if (files.length < 200) {
  fail('only ' + files.length + ' source files were discovered — a check that finds (almost) nothing is a FAILURE, not a pass');
}
const sources = new Map(files.map((f) => [f, stripComments(read(f))]));

const demo = sources.get('src/data/demoData.ts') ?? '';
const ownerSrc = sources.get('src/config/purchaseOrderValue.ts') ?? '';

/* The exact removed derivation, comments stripped — so the §Phase records that
   QUOTE `i.quantity * i.unitPrice` are not counted as a live definition. */
const inlineHits = [...sources]
  .filter(([, s]) => /i\.quantity \* i\.unitPrice/.test(s) || /items\.reduce\(\(s, i\)/.test(s))
  .map(([f]) => f);

const pairs = [
  ['the ONE owner exists', /export function purchaseOrderValueGbp/.test(ownerSrc)],
  ['the canonical field name is declared in the ONE owner', /PO_VALUE_FIELD_NAME = 'poValue'/.test(ownerSrc)],
  ['the retired aliases are RECORDED in the ONE owner', /RETIRED_PO_VALUE_FIELD_NAMES = \['poValueGbp', 'partnerPayoutValueGbp'\]/.test(ownerSrc)],
  ['the canonical seed imports the ONE owner', /from'@\/config\/purchaseOrderValue'|from '@\/config\/purchaseOrderValue'/.test(demo)],
  ['the canonical seed no longer derives a PO total inline', !/i\.quantity \* i\.unitPrice/.test(demo) && !/items\.reduce\(/.test(demo)],
  ['no source file derives a PO total inline any more', inlineHits.length === 0],
];
for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }
if (inlineHits.length) console.log('      still inline in: ' + inlineHits.join(', '));

/* ---------- C. THE FINANCE/ACCOUNTING GROUP USES THE CANONICAL NAME ---------- */
console.log('C. THE FINANCE/ACCOUNTING GROUP READS THE CANONICAL FIELD NAME');
/* This is a NAMED group (not a tree-wide scan) because later batches migrate the
   remaining readers — the screen view-models — one group at a time. Every file that
   DECLARED or READ the alias `poValueGbp` for the PO's value must now use the
   canonical `poValue`; the ONE owner is the only place the retired name may appear. */
const FINANCE_GROUP = [
  'src/types.ts',
  'src/lib/finance/accountingSeam.ts',
  'src/lib/finance/financialReconciliation.ts',
  'src/data/demoStore.ts',
];
const groupPairs = [];
for (const f of FINANCE_GROUP) {
  const s = sources.get(f);
  if (s === undefined) { fail(f + ': could not be read — a check that finds nothing is a FAILURE'); continue; }
  groupPairs.push(['the retired alias `poValueGbp` is gone from ' + f, !/poValueGbp/.test(s)]);
}
/* POSITIVE, so the rename cannot be a silent no-op: the reconcilers now WRITE the
   canonical name, and the accounting seam READS it. */
groupPairs.push([
  'the reconciler writes the canonical `poValue`',
  /poValue: po\?\.poValue \?\? payment\.amountGbp/.test(sources.get('src/lib/finance/financialReconciliation.ts') ?? ''),
]);
groupPairs.push([
  'the accounting seam posts the canonical `poValue`',
  /grossValue: input\.poValue\b/.test(sources.get('src/lib/finance/accountingSeam.ts') ?? ''),
]);
for (const [what, okv] of groupPairs) { if (okv) pass(what); else fail(what); }

/* ---------- D. THE RETIRED ALIAS IS GONE TREE-WIDE (one field name achieved) ---------- */
console.log('D. THE RETIRED ALIAS `poValueGbp` IS GONE FROM THE WHOLE SOURCE TREE');
/* The ONE owner RECORDS the retired name; it is the only file allowed to contain it.
   Every other file in src/ and server/ must now use the canonical `poValue`. */
const aliasHits = [...sources]
  .filter(([f]) => f !== 'src/config/purchaseOrderValue.ts')
  .filter(([, s]) => /\bpoValueGbp\b/.test(s))
  .map(([f]) => f);
if (aliasHits.length === 0) {
  pass('no source file names the retired alias `poValueGbp` — the ONE owner is the only place it may appear');
} else {
  fail('the retired alias `poValueGbp` is still LIVE in: ' + aliasHits.join(', '));
}
if (/RETIRED_PO_VALUE_FIELD_NAMES/.test(ownerSrc)) {
  pass('the ONE owner still RECORDS the retired alias (so the change stays reviewable)');
} else {
  fail('the ONE owner no longer records the retired alias — the record was deleted, not the name');
}
/* The screens' display fields are the same PO value, so they carry the canonical name. */

console.log('');
console.log('PO_TOTAL_SSOT: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
if (failures > 0) process.exit(1);
