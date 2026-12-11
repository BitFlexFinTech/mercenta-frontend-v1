#!/usr/bin/env node
/**
 * §P6 (2026-12-11) — GATE: the PO gate, the PRE-FILLED customs declaration, and ONE Incoterms owner.
 *
 * WHY THIS EXISTS. Two defects of the same class this gate now stops:
 *   1. A booking did not carry the PO's own id, and the customs declaration was not
 *      pre-filled — so the brand (or the platform) had to retype what the PO already held.
 *   2. The Incoterm had TWO owners that DISAGREED: `shippingCommercial.ts` said "DDP"
 *      (the recorded owner decision D3) while `customs.ts` said "DAP" — and the customs
 *      invoice (`src/lib/customsDocs.ts`) printed the wrong one. Two owners of one fact.
 *
 * WHAT IT PROVES.
 *   1. The server booking record carries BOTH `poId` and `poNumber`.
 *   2. It carries a PRE-FILLED customs declaration (hsCode, description, value, origin,
 *      incoterm, importer-of-record).
 *   3. `/api/shipping/book` is PO-GATED (400 PO_REQUIRED without a poNumber).
 *   4. The Incoterm has ONE owner — `customs.ts` DERIVES it and holds no literal.
 *   5. The Supabase twin mirrors the PO gate and the customs declaration.
 *   6. The twin's customs identity AGREES with the platform's owner (no drift).
 *
 * Mutation-proved able to fail (a planted `'DAP'` literal in customs.ts → FAIL;
 * restored byte-identical).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FUNCTIONS = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(p, 'utf8');
function slice(s, start, end) {
  const a = s.indexOf(start);
  if (a < 0) return '';
  const b = s.indexOf(end, a);
  return b < 0 ? s.slice(a) : s.slice(a, b);
}

console.log('PO GATE + CUSTOMS PRE-FILL (measured)\n');

const engine = read(join(ROOT, 'server/dhlApiProxy.ts'));
const server = read(join(ROOT, 'server.ts'));
const customs = read(join(ROOT, 'src/config/customs.ts'));
const commercial = read(join(ROOT, 'src/config/shippingCommercial.ts'));
const company = read(join(ROOT, 'src/config/company.ts'));
const twin = read(join(FUNCTIONS, 'platform-dhl-book/index.ts'));
const twinIdentity = read(join(FUNCTIONS, '_shared/customsIdentity.ts'));

/* 1. The server booking record carries poId + poNumber. */
const rec = slice(engine, 'const record: BookedDhlShipment = {', '\n    };');
if (!/poId:/.test(rec)) fail('the server booking record must carry poId');
else if (!/poNumber:/.test(rec)) fail('the server booking record must carry poNumber');
else pass('the server booking record carries BOTH poId and poNumber');

/* 2. The server booking record carries a PRE-FILLED customs declaration. */
let customsOk = true;
for (const f of ['customs: {', 'hsCode:', 'description:', 'declaredValueGbp:', 'originCountryCode:', 'incoterms:', 'importerOfRecord:']) {
  if (!rec.includes(f)) { fail('the server booking record is missing the customs field ' + f); customsOk = false; }
}
if (customsOk) pass('the server booking record carries a PRE-FILLED customs declaration (7 fields)');

/* 3. The PO gate: /api/shipping/book refuses without a PO. */
if (!/app\.post\("\/api\/shipping\/book"[\s\S]{0,600}PO_REQUIRED/.test(server)) {
  fail('the /api/shipping/book route must be PO-GATED (400 PO_REQUIRED without a poNumber)');
} else pass('the /api/shipping/book route is PO-GATED (400 PO_REQUIRED without a poNumber)');

/* 4. The Incoterm has ONE owner. */
if (!/import \{ SHIPPING_INCOTERM \} from '\.\/shippingCommercial'/.test(customs)) {
  fail('customs.ts must DERIVE the Incoterm from shippingCommercial.ts (the ONE owner)');
} else pass('customs.ts derives the Incoterm from shippingCommercial.ts (ONE owner)');
if (/DEFAULT_INCOTERMS = '(DAP|DDP)'/.test(customs)) {
  fail('customs.ts must NOT hold its own Incoterm literal (the drift this gate exists for)');
} else pass('customs.ts holds no Incoterm literal of its own');

/* 5. The twin mirrors the PO gate + the customs declaration. */
const twinRec = slice(twin, 'const record = {', '\n  };');
if (!/poId:/.test(twinRec) || !/poNumber:/.test(twinRec)) fail('the Supabase twin booking record must carry poId + poNumber');
else pass('the Supabase twin booking record carries poId + poNumber');
if (!/customs: \{/.test(twinRec) || !/importerOfRecord:/.test(twinRec)) fail('the Supabase twin booking record must carry the customs declaration');
else pass('the Supabase twin booking record carries the customs declaration');
const twinSan = slice(twin, 'function sanitizeForViewer', '\n  if (viewerTier');
if (!/poId:/.test(twinSan) || !/customs:/.test(twinSan)) fail('the twin viewer whitelist must carry poId + customs (it stripped them)');
else pass('the twin viewer whitelist carries poId + customs');

/* 6. The twin's customs identity AGREES with the platform's owner (no drift). */
const eori = (company.match(/eoriNumber:\s*'([^']+)'/) || [])[1];
const vat = (company.match(/vatNumber:\s*'([^']+)'/) || [])[1];
const incoterm = (commercial.match(/SHIPPING_INCOTERM\s*=\s*"([^"]+)"/) || [])[1];
if (!eori || !vat || !incoterm) fail('the platform owner yielded no EORI/VAT/Incoterm (a check that finds nothing is a failure)');
else if (!twinIdentity.includes(`eori: '${eori}'`)) fail('the twin EORI DRIFTS from company.ts (' + eori + ')');
else if (!twinIdentity.includes(`vat: '${vat}'`)) fail('the twin VAT DRIFTS from company.ts (' + vat + ')');
else if (!twinIdentity.includes(`DEFAULT_INCOTERMS = '${incoterm}'`)) fail('the twin Incoterm DRIFTS from shippingCommercial.ts (' + incoterm + ')');
else pass('the twin customs identity matches the platform owner (EORI, VAT, Incoterm = ' + incoterm + ')');

/* 7. The viewer whitelist must NOT strip the PO gate or the customs declaration. */
const san = slice(engine, 'sanitizeShipmentForViewer(s: BookedDhlShipment', '\n    if (viewerTier');
if (!/poId:/.test(san) || !/customs:/.test(san)) fail('sanitizeShipmentForViewer must carry poId + customs (a whitelist that strips them hides the fix)');
else pass('the viewer whitelist carries poId + customs (the viewer RECEIVES them)');

console.log('\nPO_GATE_CUSTOMS: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
