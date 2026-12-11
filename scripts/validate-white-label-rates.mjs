#!/usr/bin/env node
/**
 * §P5 (2026-12-11) — GATE: the brand-facing rates are WHITE-LABELLED.
 *
 * WHY THIS EXISTS. The rate engine returned the CARRIER's own product code
 * ('P' / 'Y' / 'K') and the carrier's own product name ("DHL Express Worldwide
 * (Priority)") straight to a BRAND, and the preview reference read "DHL-…". The
 * literal-token gate (`validate-no-carrier-exposure`) CANNOT catch this class,
 * because the leak is a RUNTIME VALUE, not a literal in the JSX.
 *
 * WHAT IT PROVES.
 *   1. The PUBLIC channel list carries NO carrier service code — the rateId→service
 *      map is SERVER-ONLY.
 *   2. No browser component imports the server-only map.
 *   3. The server's brand payload is white-labelled: a `rates` list, cheapest first,
 *      exactly one `bestRate`, and NO `productCode` / `productName` / `quoteServices`.
 *   4. The Supabase twin does the SAME — the mirror is FIXED, not mirrored.
 *   5. The preview reference is MERCENTA-branded, not a carrier token.
 *   6. The homepage channel list AGREES with the platform's owner (no drift).
 *   7. The brand-facing UI reads `rates`, never the internal shapes.
 *
 * Mutation-proved able to fail (a planted carrier product code in the brand payload
 * → FAIL; restored byte-identical).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const FUNCTIONS = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(p, 'utf8');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

console.log('WHITE-LABEL RATES (measured)\n');

const publicSrc = read(join(ROOT, 'src/config/shippingChannels.ts'));
const serverMap = read(join(ROOT, 'server/shippingRateMap.ts'));
const serverEngine = read(join(ROOT, 'server/dhlApiProxy.ts'));
const twinChannels = read(join(FUNCTIONS, '_shared/shippingChannels.ts'));
const twinCalc = read(join(FUNCTIONS, '_shared/dhlCalc.ts'));
const portal = read(join(ROOT, 'src/next/screens/dhl/DhlMyDhlPortal.tsx'));
const wizard = read(join(ROOT, 'src/next/screens/dhl/DhlShipmentWizard.tsx'));

/* 1. The PUBLIC list carries no carrier service code. */
if (/internalServiceCode|serviceCode\s*:/.test(publicSrc)) {
  fail('src/config/shippingChannels.ts must NOT carry a carrier service code (it is the PUBLIC list)');
} else pass('the PUBLIC channel list carries no carrier service code');

/* 2. The server-only map exists. */
if (!/RATE_TO_SERVICE/.test(serverMap)) fail('server/shippingRateMap.ts must hold the SERVER-ONLY rateId\u2192service map');
else pass('the SERVER-ONLY rateId\u2192service map exists');

/* 3. No browser component imports the server-only map. */
const browserFiles = walk(join(ROOT, 'src'));
const importers = browserFiles.filter((f) => /from\s+['"][^'"]*shippingRateMap['"]/.test(read(f)));
if (importers.length) {
  fail('a BROWSER file imports the server-only map: ' + importers.map((f) => f.replace(ROOT + '/', '')).join(', '));
} else pass('no browser file imports the server-only map (' + browserFiles.length + ' files scanned)');

/* 4. The server's brand payload is white-labelled. */
const baseStart = serverEngine.indexOf('const baseResponse = {');
const baseEnd = serverEngine.indexOf('\n    };', baseStart);
const baseBlock = serverEngine.slice(baseStart, baseEnd);
let serverOk = true;
for (const bad of ['productCode:', 'productName:', 'quoteServices:']) {
  if (baseBlock.includes(bad)) { fail('the server brand payload still carries ' + bad); serverOk = false; }
}
if (!baseBlock.includes('rates,')) { fail('the server brand payload must carry the white-labelled `rates`'); serverOk = false; }
if (!serverEngine.includes('channelsWithService()')) { fail('the server rates must be built from the ONE channel owner'); serverOk = false; }
if (!/\.sort\(\(a, b\) => a\.totalShippingGbp - b\.totalShippingGbp\)/.test(serverEngine)) { fail('the server rates must be sorted CHEAPEST FIRST'); serverOk = false; }
if (!/bestRate: i === 0/.test(serverEngine)) { fail('exactly one rate must be marked bestRate'); serverOk = false; }
if (serverOk) pass('the server brand payload is white-labelled (rates, cheapest first, one Best Rate, no carrier code)');

/* 5. The twin does the SAME (the mirror is fixed, not mirrored). */
const twinBaseStart = twinCalc.indexOf('const baseResponse = {');
const twinBaseEnd = twinCalc.indexOf('\n  };', twinBaseStart);
const twinBase = twinCalc.slice(twinBaseStart, twinBaseEnd);
let twinOk = true;
for (const bad of ['productCode:', 'productName:', 'quoteServices:']) {
  if (twinBase.includes(bad)) { fail('the Supabase twin brand payload still carries ' + bad); twinOk = false; }
}
if (!twinBase.includes('rates,')) { fail('the Supabase twin brand payload must carry the white-labelled `rates`'); twinOk = false; }
if (!twinCalc.includes('channelsWithService()')) { fail('the twin rates must be built from the shared channel owner'); twinOk = false; }
if (twinOk) pass('the Supabase twin is white-labelled too (mirror FIXED, not mirrored)');

/* 6. The preview reference is Mercenta-branded, not a carrier token. */
let refOk = true;
if (/previewWaybillRef: `DHL-/.test(serverEngine)) { fail('the server preview reference must not read "DHL-"'); refOk = false; }
if (/previewWaybillRef: `DHL-/.test(twinCalc)) { fail('the twin preview reference must not read "DHL-"'); refOk = false; }
if (!/previewWaybillRef: `MER-/.test(serverEngine) || !/previewWaybillRef: `MER-/.test(twinCalc)) {
  fail('both the server and the twin must brand the preview reference MER-'); refOk = false;
}
if (refOk) pass('the preview reference is MERCENTA-branded in both the server and the twin');

/* 7. The homepage channel list AGREES with the platform's owner (no drift). */
const rateIds = (s) => (s.match(/rateId: '(MR-[A-Z0-9-]+)'/g) || []).map((m) => m.match(/'([^']+)'/)[1]).sort();
const names = (s) => (s.match(/channelName: '([^']+)'/g) || []).map((m) => m.match(/'([^']+)'/)[1]).sort();
const svcPairs = (s) => (s.match(/'(MR-[A-Z0-9-]+)': '(P|Y|K)'/g) || []).slice().sort();
if (rateIds(publicSrc).length === 0) fail('the platform channel list yielded NO rateIds (a check that finds nothing is a failure)');
else if (JSON.stringify(rateIds(publicSrc)) !== JSON.stringify(rateIds(twinChannels))) {
  fail('the homepage channel list rateIds DRIFT from the platform owner');
} else pass('the homepage channel list rateIds match the platform owner (' + rateIds(publicSrc).length + ')');
if (JSON.stringify(names(publicSrc)) !== JSON.stringify(names(twinChannels))) {
  fail('the homepage channel list channelNames DRIFT from the platform owner');
} else pass('the homepage channel list channelNames match the platform owner');
if (svcPairs(serverMap).length === 0) fail('the server-only map yielded NO rateId\u2192service pairs (a check that finds nothing is a failure)');
else if (JSON.stringify(svcPairs(serverMap)) !== JSON.stringify(svcPairs(twinChannels))) {
  fail('the homepage rateId\u2192service map DRIFTS from the server-only map');
} else pass('the homepage rateId\u2192service map matches the server-only map (' + svcPairs(serverMap).length + ')');

/* 8. The brand-facing UI reads `rates`, never the internal shapes. */
if (/quoteServices/.test(portal)) fail('DhlMyDhlPortal.tsx must not read quoteServices (internal only)');
else pass('DhlMyDhlPortal.tsx reads only the white-labelled rates');
if (/quoteServices|selectedServiceCode/.test(wizard)) fail('DhlShipmentWizard.tsx must not read quoteServices/selectedServiceCode');
else pass('DhlShipmentWizard.tsx selects by opaque rateId, never a carrier service code');
if (!/Best Rate/.test(portal) || !/Best Rate/.test(wizard)) fail('both brand-facing rate lists must show a "Best Rate" marker');
else pass('both brand-facing rate lists show a "Best Rate" marker');

console.log('\nWHITE_LABEL_RATES: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
