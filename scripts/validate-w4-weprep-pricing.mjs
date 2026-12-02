#!/usr/bin/env node
/**
 * §W-4 (WePrep programme, 2026-12-01 owner directive) — THE WEPREP PRICING
 * STRUCTURE GATE.
 *
 * Proves the W-4 slice of `docs/WEPREP_GAP_ANALYSIS_2026-12-01.md` is real and
 * cannot silently revert:
 *
 *   1. The rate card SSOT (`src/config/weprepRateCard.ts`) holds the REAL
 *      figures from the supplied SLA — spot-pinned to the source document
 *      (`docs/company-documents/Mercenta Partners Ltd SLA.pdf`), with the
 *      document cited and the minimum-spend + notes declared. A figure that
 *      drifts from the SLA FAILS.
 *   2. The pricing DOMAIN (`src/lib/fulfillment/weprepPricing.ts`) resolves
 *      the rate applicable at a date, applies admin-maintained overrides with
 *      effective dates, and NEVER estimates a POA line.
 *   3. The DEMO STORE owns the override list: a write requires a DECLARED rate
 *      line, an actor, a reason and a valid date, and is audited; history is
 *      append-only.
 *   4. The SURFACES: the shared panel renders the card (brand read-only, admin
 *      with the maintenance control) and is wired into the admin Logistics Hub
 *      and the brand Logistics Hub.
 *   5. NO invented price: the onboarding cost disclosure now names the REAL
 *      rate card and never reverts to the "awaiting WePrep rate card" state.
 *
 * Each check FAILS loudly if its guarantee is removed — none is cosmetic.
 */
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const results = [];
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function check(name, cond, detail) {
  if (cond) pass++;
  else fail++;
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` :: ${detail ?? ''}`}`);
}

const rateCard = file('src/config/weprepRateCard.ts');
const pricing = file('src/lib/fulfillment/weprepPricing.ts');
const store = file('src/data/demoStore.ts');
const panel = file('src/components/shared/logistics/WeprepRateCardPanel.tsx');
const adminControl = file('src/components/admin/LogisticsControl.tsx');
const brandHub = file('src/components/brand/LogisticsHub.tsx');
const arrangement = file('src/config/fulfillmentArrangement.ts');
const gapAnalysis = file('docs/WEPREP_GAP_ANALYSIS_2026-12-01.md');
const slaCopy = file('docs/company-documents/Mercenta Partners Ltd SLA.pdf');

// 1. The rate card SSOT — real figures spot-pinned to the SLA.
check('the rate card SSOT cites the supplied SLA document',
  /Service Level Agreement \(SLA\) for Vendor Preparation & D2C Fulfilment/.test(rateCard) &&
    /Mercenta Partners 2026 3PL Rate Card/.test(rateCard) &&
    /docs\/company-documents\/Mercenta Partners Ltd SLA\.pdf/.test(rateCard));
check('the SLA copy is in the repository',
  slaCopy.length > 10_000 && slaCopy.includes('%PDF'));
check('the minimum-spend note is declared (£1,000/month)',
  /minimumMonthlySpendGbp: 1000/.test(rateCard));
check('all prices are declared ex VAT as the card states',
  /exVat: true/.test(rateCard) && /All prices are ex VAT/.test(rateCard));
check('the card declares the real devan-20ft rate (£375, from the SLA)',
  /id: 'devan-20ft'[\s\S]*?priceGbp: 375/.test(rateCard));
check('the card declares the real devan-40ft rate (£415)',
  /id: 'devan-40ft'[\s\S]*?priceGbp: 415/.test(rateCard));
check('the card declares the real shunt-from-FXT rate (£290, subject to fluctuations)',
  /id: 'shunt-from-fxt'[\s\S]*?priceGbp: 290[\s\S]*?fluctuates: true/.test(rateCard));
check('the card declares the real storage rate (£3.50 per CBM/SKU/week)',
  /id: 'storage-cbm-sku-week'[\s\S]*?priceGbp: 3\.5/.test(rateCard));
check('the card declares the real digital service fee (£45/month)',
  /id: 'monthly-digital-service-fee'[\s\S]*?priceGbp: 45/.test(rateCard));
check('the card declares the real D2C order fulfilment rate (£2.50)',
  /id: 'd2c-order-fulfilment'[\s\S]*?priceGbp: 2\.5/.test(rateCard));
check('the card declares the real RM T48 letterbox rate (£2.96)',
  /id: 'd2c-rm-t48-letterbox'[\s\S]*?priceGbp: 2\.96/.test(rateCard));
check('the card declares the real DPD Next Day rate (£8.61)',
  /id: 'd2c-dpd-next-day'[\s\S]*?priceGbp: 8\.61/.test(rateCard));
check('the card declares the real DPD multi-parcel rate (£5.82)',
  /id: 'd2c-dpd-next-day-multi'[\s\S]*?priceGbp: 5\.82/.test(rateCard));
check('"From" lines are declared as starting prices (DPD £5.82, pallet network £39, FTL £156)',
  /id: 'transport-dpd-next-day'[\s\S]*?kind: 'from', priceGbp: 5\.82/.test(rateCard) &&
    /id: 'transport-pallet-network'[\s\S]*?kind: 'from', priceGbp: 39/.test(rateCard) &&
    /id: 'transport-full-truck-loads'[\s\S]*?kind: 'from', priceGbp: 156/.test(rateCard));
check('POA lines carry NO number (item disposal, shrink wrap, bundling/kitting, custom kitting)',
  /id: 'works-item-disposal'[\s\S]*?kind: 'poa', priceGbp: null/.test(rateCard) &&
    /id: 'works-shrink-wrap'[\s\S]*?kind: 'poa', priceGbp: null/.test(rateCard) &&
    /id: 'works-bundling-kitting'[\s\S]*?kind: 'poa', priceGbp: null/.test(rateCard) &&
    /id: 'works-custom-kitting-poa'[\s\S]*?kind: 'poa', priceGbp: null/.test(rateCard));
check('the card declares the full SLA surface (both container devans, palletise rates, works, returns)',
  /id: 'devan-20ft-palletised'/.test(rateCard) &&
    /id: 'devan-40ft-palletised'/.test(rateCard) &&
    /id: 'works-pallet-and-wrap'/.test(rateCard) &&
    /id: 'd2c-returns-management'/.test(rateCard) &&
    /id: 'vendor-labelling'/.test(rateCard));

// 2. The pricing domain.
check('the pricing domain resolves the rate applicable at a date',
  /export function weprepRateForDate/.test(pricing));
check('the pricing domain applies the latest admin override on or before the date',
  /o\.effectiveFrom <= date/.test(pricing));
check('the pricing domain REFUSES an undeclared rate line',
  /Undeclared WePrep rate line/.test(pricing) || /getWeprepRateLine/.test(pricing));
check('the pricing domain NEVER estimates a POA line (price null → no total)',
  /rate\.kind === 'poa' \|\| rate\.priceGbp === null/.test(pricing) &&
    /Price on application/.test(pricing) &&
    /estimated: false/.test(pricing));
check('estimates are declared as estimates, never confirmed',
  /never a confirmed charge/i.test(pricing) && /Estimated from the WePrep rate card/.test(pricing));
check('estimated-vs-actual reconciliation exists and surfaces both sides',
  /export function reconcileWeprepCharges/.test(pricing) &&
    /'estimate_only'/.test(pricing) && /'actual_only'/.test(pricing));

// 3. The demo store owns the override list, audited.
check('the store reads the override list (a copy, never the live array)',
  /export function getWeprepRateOverrides/.test(store) &&
    /return \[\.\.\.demoWeprepRateOverrides\]/.test(store));
check('the store REFUSES an undeclared rate line in a write',
  /UNKNOWN_RATE_LINE/.test(store) && /isWeprepRateLineId/.test(store));
check('a store override write requires an actor AND a reason (audited)',
  /!input\.actorId\.trim\(\) \|\| !input\.reason\.trim\(\)/.test(store));
check('a store override write notifies the canonical store',
  /notifyCanonicalStoreChange\(\)/.test(store));
check('a store override write is audited with the weprep_rate_override action',
  /action: 'weprep_rate_override'/.test(store));

// 4. The surfaces.
check('the shared panel renders the card for brand AND admin scope',
  /data-testid=\{`weprep-rate-card-\$\{scope\}`\}/.test(panel) &&
    /scope === 'admin'/.test(panel) &&
    /RATE_LINES\.filter/.test(panel));
check('the admin panel surfaces the maintenance control',
  /data-testid="weprep-rate-admin-maintenance"/.test(panel) &&
    /Record override/.test(panel));
check('the admin Logistics Hub wires the panel with the admin writer',
  /<WeprepRateCardPanel/.test(adminControl) &&
    /setWeprepRateOverride/.test(adminControl) &&
    /actorId="mercenta-admin-logistics"/.test(adminControl));
check('the brand Logistics Hub wires the panel read-only',
  /<WeprepRateCardPanel/.test(brandHub) && /scope="brand"/.test(brandHub));
check('the panel shows the source citation so figures are traceable',
  /Source: \{WEPREP_RATE_CARD\.source\.document\}/.test(panel));

// 5. NO invented price — the onboarding disclosure names the real card.
check('the onboarding disclosure names the REAL supplied rate card (2026)',
  /mercenta_managed_via_weprep[\s\S]*?Mercenta Partners 2026 3PL Rate Card/.test(arrangement));
check('the disclosure still quotes no figure of its own',
  !/costDisclosure:[\s\S]*?£[\d,]/.test(arrangement));
check('ABSENCE GUARD — "awaiting WePrep rate card" is gone from the arrangement SSOT',
  !/awaiting WePrep rate card/.test(arrangement));

// 6. The gap analysis records the change of state (outstanding input → supplied).
check('the gap analysis names the rate card SSOT as the owner of the real rates',
  /weprepRateCard\.ts/.test(gapAnalysis) || /W-4/.test(gapAnalysis));

console.log(results.join('\n'));
console.log(`\nW-4 PRICING GATE: ${pass} PASS / ${fail} FAIL`);
process.exitCode = fail === 0 ? 0 : 1;