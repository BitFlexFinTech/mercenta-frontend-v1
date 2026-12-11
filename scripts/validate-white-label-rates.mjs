#!/usr/bin/env node
/**
 * §CORRECTION (2026-12-12) — GATE: THE BRAND-FACING RATES NAME THE CARRIER, AND THE
 * COMMERCIAL BACK END STAYS SERVER-SIDE.
 *
 * WHY. §P5 made the brand rate list WHITE-LABELLED — no carrier name, no service name.
 * The owner has corrected that: a brand SHOULD see which carrier is shipping its goods
 * (carrier name, service name, tracking number, waybill). What must never reach a brand
 * is the commercial back end: the carrier account numbers and billing group, the raw
 * carrier cost, the negotiated rate and discount, the shipping commission and margin,
 * and EasyPost and its IDs. The brand sees Mercenta's final Freight Rate under a
 * Mercenta billing reference.
 *
 * So this gate now REQUIRES the carrier and the service name in the brand payload — a
 * future session cannot quietly re-hide them and stay green — and still FORBIDS the
 * back end.
 *
 * WHAT IT PROVES.
 *   1. The PUBLIC channel list carries NO carrier service code: the rateId→service map
 *      is SERVER-ONLY, so a browser cannot map a rateId back to a carrier product code.
 *   2. No browser component imports the server-only map.
 *   3. The server's brand payload carries `rates` (cheapest first, exactly one Best
 *      Rate), NAMES the carrier from the ONE policy owner and the service name, and
 *      carries no productCode / quoteServices / _internal back end.
 *   4. The Supabase twin does the SAME — the mirror is FIXED, not mirrored — and its
 *      carrier name is drift-checked against the platform's policy owner.
 *   5. The preview reference is MERCENTA-branded (`MER-`), not a carrier token.
 *   6. The brand-facing UI reads `rates` and shows the carrier, the service, the
 *      Freight Rate and the Best Rate marker.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const FUNCTIONS = "/Users/tadii/Desktop/1. Mercenta/supabase/functions";
const NEWLINE = String.fromCharCode(10);

let failures = 0;
const fail = (m) => { failures++; console.log("  \u2717 " + m); };
const pass = (m) => console.log("  \u2713 " + m);
const read = (p) => readFileSync(p, "utf8");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry === ".git") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

console.log("BRAND-FACING RATES — carrier named, back end hidden (measured)\n");
const publicSrc = read(join(ROOT, "src/config/shippingChannels.ts"));
const serverMap = read(join(ROOT, "server/shippingRateMap.ts"));
const serverEngine = read(join(ROOT, "server/dhlApiProxy.ts"));
const policy = read(join(ROOT, "src/config/carrierPolicy.ts"));
const twinChannels = read(join(FUNCTIONS, "_shared/shippingChannels.ts"));
const twinCalc = read(join(FUNCTIONS, "_shared/dhlCalc.ts"));
const portal = read(join(ROOT, "src/next/screens/dhl/DhlMyDhlPortal.tsx"));
const wizard = read(join(ROOT, "src/next/screens/dhl/DhlShipmentWizard.tsx"));

/* 1. The PUBLIC list carries no carrier service code. */
if (/internalServiceCode|serviceCode\s*:/.test(publicSrc)) {
  fail("src/config/shippingChannels.ts must NOT carry a carrier service code (it is the PUBLIC list)");
} else pass("the PUBLIC channel list carries no carrier service code");

/* 2. The server-only map exists. */
if (!/RATE_TO_SERVICE/.test(serverMap)) fail("server/shippingRateMap.ts must hold the SERVER-ONLY rateId→service map");
else pass("the SERVER-ONLY rateId→service map exists");

/* 3. No browser component imports the server-only map. */
const browserFiles = walk(join(ROOT, "src"));
const importers = browserFiles.filter((f) => /from\s+["'][^"']*shippingRateMap["']/.test(read(f)));
if (importers.length) {
  fail("a BROWSER file imports the server-only map: " + importers.map((f) => f.replace(ROOT + "/", "")).join(", "));
} else pass("no browser file imports the server-only map (" + browserFiles.length + " files scanned)");

/* 4. The server's BRAND payload names the carrier and the service, and hides the back end. */
const baseStart = serverEngine.indexOf("const baseResponse = {");
const baseEnd = serverEngine.indexOf(NEWLINE + "    };", baseStart);
const baseBlock = serverEngine.slice(baseStart, baseEnd);
let serverOk = true;
for (const bad of ["productCode:", "productName:", "quoteServices:", "_internal:"]) {
  if (baseBlock.includes(bad)) { fail("the server brand payload still carries " + bad); serverOk = false; }
}
if (!baseBlock.includes("rates,")) { fail("the server brand payload must carry the `rates` list"); serverOk = false; }
/* §CORRECTION (2026-12-12) — the CARRIER and the SERVICE are REQUIRED on every rate.
   They live on the RATE OBJECTS (inside `rates`), not on the response envelope, so the
   check reads the executable rates builder rather than the response literal. */
const ratesStart = serverEngine.indexOf("const rates = channelsWithService()");
const ratesEnd = serverEngine.indexOf(".map((r, i) => ({ ...r, bestRate: i === 0 }));", ratesStart);
const ratesBlock = ratesStart === -1 || ratesEnd === -1 ? "" : serverEngine.slice(ratesStart, ratesEnd);
if (!ratesBlock) { fail("the server rates builder could not be read (a check that finds nothing is a failure)"); serverOk = false; }
if (!ratesBlock.includes("carrierName:")) { fail("every server rate must NAME THE CARRIER (owner correction 2026-12-12)"); serverOk = false; }
if (!ratesBlock.includes("serviceName:")) { fail("every server rate must name the carrier SERVICE"); serverOk = false; }
/* A rate is now BRAND-FACING, so the back end must not ride along inside one either. */
for (const bad of ["productCode:", "productName:", "_internal:"]) {
  if (ratesBlock.includes(bad)) { fail("a brand-facing RATE still carries " + bad); serverOk = false; }
}
if (!serverEngine.includes("carrierNameForRateId(")) {
  fail("the carrier name must be resolved by carrierNameForRateId() from the ONE policy owner, never retyped");
  serverOk = false;
}
if (!serverEngine.includes("channelsWithService()")) { fail("the server rates must be built from the ONE channel owner"); serverOk = false; }
if (!/\.sort\(\(a, b\) => a\.totalShippingGbp - b\.totalShippingGbp\)/.test(serverEngine)) { fail("the server rates must be sorted CHEAPEST FIRST"); serverOk = false; }
if (!/bestRate: i === 0/.test(serverEngine)) { fail("exactly one rate must be marked bestRate"); serverOk = false; }
if (serverOk) pass("the server brand payload names the carrier (from the policy owner) and the service, is cheapest-first with one Best Rate, and carries no product code, quote services or _internal back end");

/* 5. The twin does the SAME (the mirror is FIXED, not mirrored). */
const twinBaseStart = twinCalc.indexOf("const baseResponse = {");
const twinBaseEnd = twinCalc.indexOf(NEWLINE + "  };", twinBaseStart);
const twinBase = twinCalc.slice(twinBaseStart, twinBaseEnd);
let twinOk = true;
for (const bad of ["productCode:", "productName:", "quoteServices:", "_internal:"]) {
  if (twinBase.includes(bad)) { fail("the Supabase twin brand payload still carries " + bad); twinOk = false; }
}
if (!twinBase.includes("rates,")) { fail("the Supabase twin brand payload must carry the `rates` list"); twinOk = false; }
const twinRatesStart = twinCalc.indexOf("const rates = channelsWithService()");
const twinRatesEnd = twinCalc.indexOf(".map((r, i) => ({ ...r, bestRate: i === 0 }));", twinRatesStart);
const twinRatesBlock = twinRatesStart === -1 || twinRatesEnd === -1 ? "" : twinCalc.slice(twinRatesStart, twinRatesEnd);
if (!twinRatesBlock) { fail("the twin rates builder could not be read (a check that finds nothing is a failure)"); twinOk = false; }
if (!twinRatesBlock.includes("carrierName:")) { fail("every twin rate must NAME THE CARRIER"); twinOk = false; }
if (!twinRatesBlock.includes("serviceName:")) { fail("every twin rate must name the carrier SERVICE"); twinOk = false; }
for (const bad of ["productCode:", "productName:", "_internal:"]) {
  if (twinRatesBlock.includes(bad)) { fail("a brand-facing TWIN rate still carries " + bad); twinOk = false; }
}
if (!twinCalc.includes("channelsWithService()")) { fail("the twin rates must be built from the shared channel owner"); twinOk = false; }
if (twinOk) pass("the Supabase twin names the carrier and the service too, and hides the back end (mirror FIXED, not mirrored)");

/* 6. The preview reference is Mercenta-branded, not a carrier token. */
let refOk = true;
if (/previewWaybillRef: `DHL-/.test(serverEngine)) { fail('the server preview reference must not read "DHL-"'); refOk = false; }
if (/previewWaybillRef: `DHL-/.test(twinCalc)) { fail('the twin preview reference must not read "DHL-"'); refOk = false; }
if (!/previewWaybillRef: `MER-/.test(serverEngine) || !/previewWaybillRef: `MER-/.test(twinCalc)) {
  fail("both the server and the twin must brand the preview reference MER-"); refOk = false;
}
if (refOk) pass("the preview reference is MERCENTA-branded in both the server and the twin (Mercenta's billing reference)");
/* 7. The twin AGREES with the platform's ONE owner — no drift in the rate identity. */
const rateIds = (s) => (s.match(/rateId: '(MR-[A-Z0-9-]+)'/g) || []).map((m) => m.match(/'([^']+)'/)[1]).sort();
const names = (s) => (s.match(/channelName: '([^']+)'/g) || []).map((m) => m.match(/'([^']+)'/)[1]).sort();
const svcPairs = (s) => (s.match(/'(MR-[A-Z0-9-]+)': '(P|Y|K)'/g) || []).slice().sort();
if (rateIds(publicSrc).length === 0) fail("the platform channel list yielded NO rateIds (a check that finds nothing is a failure)");
else if (JSON.stringify(rateIds(publicSrc)) !== JSON.stringify(rateIds(twinChannels))) {
  fail("the homepage channel list rateIds DRIFT from the platform owner");
} else pass("the homepage channel list rateIds match the platform owner (" + rateIds(publicSrc).length + ")");
if (JSON.stringify(names(publicSrc)) !== JSON.stringify(names(twinChannels))) {
  fail("the homepage channel list channelNames DRIFT from the platform owner");
} else pass("the homepage channel list channelNames match the platform owner");
if (svcPairs(serverMap).length === 0) fail("the server-only map yielded NO rateId→service pairs (a check that finds nothing is a failure)");
else if (JSON.stringify(svcPairs(serverMap)) !== JSON.stringify(svcPairs(twinChannels))) {
  fail("the homepage rateId→service map DRIFTS from the server-only map");
} else pass("the homepage rateId→service map matches the server-only map (" + svcPairs(serverMap).length + ")");

/* §CORRECTION (2026-12-12) — the carrier NAME is now brand-facing, so its single owner is
   the policy table and the Deno mirror must agree with it. */
const platformCarrier = (policy.match(/id:\s*"dhl",[\s\S]{0,160}?label:\s*"([^"]+)"/) || [])[1];
const twinCarrier = (twinChannels.match(/RATE_CARRIER_NAME\s*=\s*'([^']+)'/) || [])[1];
if (!platformCarrier) fail("the platform carrier label could not be read from carrierPolicy.ts (a check that finds nothing is a failure)");
else if (!twinCarrier) fail("the homepage twin declares no RATE_CARRIER_NAME — the brand-facing carrier name has no mirror");
else if (platformCarrier !== twinCarrier) fail('the twin carrier name DRIFTS from the policy owner ("' + twinCarrier + '" vs "' + platformCarrier + '")');
else pass('the twin carrier name matches the policy owner ("' + platformCarrier + '")');

/* 8. The brand-facing UI shows the carrier, the service, the Freight Rate and Best Rate. */
if (/quoteServices/.test(portal)) fail("DhlMyDhlPortal.tsx must not read quoteServices (internal only)");
else pass("DhlMyDhlPortal.tsx reads only the brand-facing rates");
if (/quoteServices|selectedServiceCode/.test(wizard)) fail("DhlShipmentWizard.tsx must not read quoteServices/selectedServiceCode");
else pass("DhlShipmentWizard.tsx selects by opaque rateId, never a carrier service code");
if (!/rate\.carrierName/.test(portal) || !/rate\.carrierName/.test(wizard)) {
  fail("BOTH brand-facing rate lists must SHOW the carrier name (owner correction 2026-12-12)");
} else pass("both brand-facing rate lists show the carrier name");
if (!/rate\.serviceName/.test(portal) || !/rate\.serviceName/.test(wizard)) {
  fail("BOTH brand-facing rate lists must show the service name");
} else pass("both brand-facing rate lists show the service name");
if (!/rate\.rateId/.test(portal) || !/rate\.rateId/.test(wizard)) {
  fail("both rate lists must show the opaque rateId the brand selects");
} else pass("both rate lists show the opaque rateId");
if (!/Best Rate/.test(portal) || !/Best Rate/.test(wizard)) fail('both brand-facing rate lists must show a "Best Rate" marker');
else pass('both brand-facing rate lists show a "Best Rate" marker');
if (!/Freight Rate/.test(portal) || !/Freight Rate/.test(wizard)) {
  fail("both rate lists must label the brand price as the Freight Rate");
} else pass("both rate lists label the brand price as the Freight Rate");

console.log("\nWHITE_LABEL_RATES: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
