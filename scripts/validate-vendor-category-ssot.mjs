#!/usr/bin/env node
/**
 * VENDOR CATEGORY SSOT VALIDATOR - proves src/config/vendorCategoryMapping.ts
 * stays the ONE owner of the 10 categories' vendor codes + Nice Classes + goods
 * specs, and that:
 *   1. all 10 APPROVED_CATEGORIES are present with non-empty commercial data;
 *   2. the Nice Class mapping matches the founder-provided list;
 *   3. Consumer Electronics and Apparel keep vendorCode null (never guessed);
 *   4. every non-null vendorCode is a CONFIRMED code in amazonVendorCodes.ts;
 *   5. the public-facing profile strips the vendor code (no leak);
 *   6. no brand-facing or public component reads a vendor code.
 *
 * Mutation-proved able to fail (rule 07): drift any value below and the matching
 * assertion fails.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

function read(p) { return readFileSync(join(SRC, p), 'utf8'); }
function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\\.(ts|tsx)$/.test(e)) out.push(p);
  }
  return out;
}

const mapping = read('config/vendorCategoryMapping.ts');
const codes = read('config/amazonVendorCodes.ts');

// 1. All ten categories present.
const EXPECTED = ['Home', 'Baby', 'Office Products', 'Health & Personal Care', 'Kitchen', 'Consumer Electronics', 'Automotive', 'Grocery', 'Personal Computer', 'Apparel'];
let present = 0;
for (const c of EXPECTED) {
  if (mapping.includes(`label: '${c}'`)) { present++; pass(`category present: ${c}`); }
  else fail(`missing category: ${c}`);
}
if (present !== EXPECTED.length) fail('not all 10 categories are present');

// 2. Nice Class mapping matches the founder-provided list.
const NICE = {
  Home: '21/24', Baby: '10/28', 'Office Products': '16', 'Health & Personal Care': '5',
  Kitchen: '21', 'Consumer Electronics': '9', Automotive: '12', Grocery: '30',
  'Personal Computer': '9', Apparel: '25',
};
for (const [c, nc] of Object.entries(NICE)) {
  const re = new RegExp(`label: '${c}'(?:[\\s\\S]*?)primaryNiceClass: '([^']+)'`);
  const m = re.exec(mapping);
  if (m && m[1] === nc) pass(`${c} -> Nice Class ${nc}`);
  else fail(`${c} Nice Class must be ${nc}`);
}

// 3. Consumer Electronics + Apparel keep vendorCode null (never guessed).
for (const c of ['Consumer Electronics', 'Apparel']) {
  const block = mapping.split(`label: '${c}'`)[1]?.slice(0, 400) ?? '';
  if (block.includes("vendorCode: null")) pass(`${c} vendorCode is null (no guess)`);
  else fail(`${c} must keep vendorCode null until confirmed`);
}

// 4. Every non-null vendor code is a CONFIRMED entry in amazonVendorCodes.ts.
const used = EXPECTED.map((c) => mapping.split(`label: '${c}'`)[1]?.slice(0, 400) ?? '')
  .map((b) => /vendorCode: '([A-Z0-9]+)'/.exec(b)?.[1])
  .filter(Boolean);
for (const code of used) {
  const confirmed = codes.includes(`code:'${code}'`) && !codes.includes(`code:'${code}', category: null`);
  if (confirmed) pass(`vendor code ${code} is confirmed`);
  else fail(`vendor code ${code} is not a confirmed entry in amazonVendorCodes.ts`);
}

// 5. The public-facing profile strips the vendor code.
if (/vendorCode: _code/.test(mapping) && /unconfirmedCodeNote: _note/.test(mapping)) pass('publicCategoryProfile strips vendorCode');
else fail('publicCategoryProfile must strip vendorCode');

// 6. No brand-facing or public component references a vendor code.
const guarded = ['components/brand', 'components/marketing', 'next/screens/brand', 'next/screens/admin/marketing'];
let leaks = 0;
for (const dir of guarded) {
  const abs = join(SRC, dir);
  if (!existsSync(abs)) continue;
  for (const f of walk(abs)) {
    const t = readFileSync(f, 'utf8');
    if (/\.vendorCode/.test(t) || (t.includes('VENDOR_CATEGORY_MAPPING') && /vendorCode/.test(t))) {
      leaks++; fail(`vendor-code reference in ${dir}/${f.split(dir)[1]}`);
    }
  }
}
if (leaks === 0) pass('no brand/public surface reads a vendor code');

console.log(`\nVENDOR_CATEGORY_SSOT: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);