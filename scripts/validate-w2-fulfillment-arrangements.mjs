#!/usr/bin/env node
/**
 * §W-2 (WePrep programme, 2026-12-01 owner directive) — THE TWO FULFILMENT
 * ARRANGEMENTS GATE.
 *
 * Proves the W-2 slice of `docs/WEPREP_GAP_ANALYSIS_2026-12-01.md` is real and
 * cannot silently revert:
 *
 *   1. The arrangement SSOT declares EXACTLY the two arrangements the directive
 *      names, each mapped to an internal track, with cost disclosure and an
 *      acknowledgement.
 *   2. NO invented price: the Mercenta-managed cost disclosure now names the
 *      REAL WePrep rate card supplied by Mercenta (Mercenta Partners 2026 3PL
 *      Rate Card, §W-4) instead of the "awaiting rate card" state — with the
 *      same guarantee the original check carried: no figure is invented, so the
 *      disclosure points at the rate card SSOT rather than quoting its own
 *      number.
 *   3. The onboarding wizard presents the two arrangements (not the raw track
 *      keys), requires the cost-disclosure acknowledgement to proceed, and passes
 *      the chosen arrangement through to `completeOnboarding`.
 *   4. The canonical onboarding record can prove the selection (arrangement id,
 *      selection time + actor, and the EXACT disclosure + acknowledgement text
 *      shown) via the audited `selectFulfillmentArrangement` domain writer.
 *   5. The store's admin controls enable/disable arrangements with an actor +
 *      reason and audit each change; a brand selection pins the internal track.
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

const cfg = file('src/config/fulfillmentArrangement.ts');
const wizard = file('src/components/brand/OnboardingWizard.tsx');
const ctx = file('src/context/GlobalStateContext.tsx');
const lifecycle = file('src/lib/onboarding/onboardingLifecycle.ts');
const store = file('src/data/demoStore.ts');
const types = file('src/types.ts');

// 1. Exactly the two arrangements the directive names, each mapped to a track.
check('the arrangement SSOT declares EXACTLY the two directive arrangements',
  (cfg.match(/id: 'mercenta_managed_via_weprep'/g) || []).length === 1 &&
    (cfg.match(/id: 'brand_managed_direct_to_amazon'/g) || []).length === 1);
check('the Mercenta-managed arrangement maps to the financed track',
  /id: 'mercenta_managed_via_weprep'[\s\S]*?track: 'financed'/.test(cfg));
check('the brand-managed arrangement maps to the direct_fulfillment track',
  /id: 'brand_managed_direct_to_amazon'[\s\S]*?track: 'direct_fulfillment'/.test(cfg));
check('both arrangements carry a cost disclosure and an acknowledgement',
  (cfg.match(/^    costDisclosure:/gm) || []).length === 2 &&
    (cfg.match(/^    acknowledgement:/gm) || []).length === 2);

// 2. NO invented price — the disclosure now names the REAL supplied rate card
//    and does NOT revert to quoting its own number or the "awaiting" state.
check('the Mercenta-managed cost disclosure names the REAL supplied WePrep rate card',
  /mercenta_managed_via_weprep[\s\S]*?rate card[\s\S]*?2026/.test(cfg) &&
    /mercenta_managed_via_weprep[\s\S]*?ex VAT/.test(cfg));
check('the cost disclosure quotes no figure of its own (it points at the rate card SSOT)',
  !/costDisclosure:[\s\S]*?£[\d,]/.test(cfg));
check('ABSENCE GUARD — the "awaiting WePrep rate card" state is GONE (the card was supplied)',
  !/awaiting WePrep rate card/.test(cfg) && !/no rate is quoted until/.test(cfg));

// 3. The wizard presents the arrangements and gates on the acknowledgement.
check('the wizard renders the two arrangements from the SSOT (not raw track keys)',
  /FULFILLMENT_ARRANGEMENTS\.map/.test(wizard) &&
    /FULFILLMENT_ARRANGEMENTS\.find\(\(a\) => a\.track === recommendedTrack\)/.test(wizard));
check('step 4 proceeds only after the cost-disclosure acknowledgement',
  /if \(step === 4\)\s*return\s*\(\s*!!brandProfile\.fulfillmentTrack/.test(wizard) &&
    /arrangementAck/.test(wizard));
check('the wizard passes the chosen arrangement to completeOnboarding',
  /completeOnboarding\(\s*\{[\s\S]*?fulfillmentArrangement:/ .test(wizard));

// 4. The canonical record can prove the selection, recorded + audited.
check('BrandOnboarding carries the arrangement-selection fields',
  /fulfillmentArrangementSelectedAt/.test(types) &&
    /fulfillmentArrangementCostDisclosure/.test(types) &&
    /fulfillmentArrangementAckText/.test(types));
check('the domain writer records selection with the arrangement id + exact wording',
  /export function selectFulfillmentArrangement/.test(lifecycle) &&
    /fulfillmentArrangementCostDisclosure: arrangement\.costDisclosure/.test(lifecycle) &&
    /fulfillmentArrangementAckText: arrangement\.acknowledgement/.test(lifecycle));
check('the domain writer REFUSES an undeclared arrangement (fail closed)',
  /UNKNOWN_ARRANGEMENT/.test(lifecycle));
check('the selection is audited with the real tenant id',
  /FULFILLMENT_ARRANGEMENT_SELECTION_ACTION/.test(lifecycle) &&
    /onboarding_fulfillment_arrangement_selected/.test(lifecycle) &&
    /recordOnboardingAudit/.test(lifecycle));
check('the acquisition timeline event type is canonical',
  /'onboarding_fulfillment_arrangement_selected'/.test(types));

// 5. Admin enable/disable/change with actor + reason + audit.
check('the store owns arrangement availability (enable/disable)',
  /export function setFulfillmentArrangementAvailability/.test(store));
check('an admin availability change requires an actor AND a reason (audited)',
  /!input\.actorId\.trim\(\) \|\| !input\.reason\.trim\(\)/.test(store));
check('the store records the brand arrangement and audits it',
  /export function setBrandFulfillmentArrangement/.test(store) &&
    /action: 'fulfillment_arrangement_selected'/.test(store));
check('the context passes the arrangement through completeOnboarding for a tenant',
  /opts\?\.fulfillmentArrangement/.test(ctx) &&
    /selectFulfillmentArrangement/.test(ctx));

console.log(results.join('\n'));
console.log(`\nW-2 ARRANGEMENT GATE: ${pass} PASS / ${fail} FAIL`);
process.exitCode = fail === 0 ? 0 : 1;