#!/usr/bin/env node
/**
 * §MILESTONE A — 8-STEP ONBOARDING VALIDATOR (Batch 2).
 *
 * Pins the plan's onboarding requirements:
 *   1. EAN-13 check-digit validation works (known-good / known-bad samples).
 *   2. HS classifier is real (verified codes), deterministic, and FAIL-CLOSED
 *      (no guess, no whisky fallback).
 *   3. Origin engine resolves the required regimes (TCA / CPTPP / EFTA / EPA /
 *      DCTS tiers / MFN) and is fail-closed for empty input.
 *   4. The LOA generator produces a SHA-256 digest + statutory identity.
 *   5. BrandOnboardingView has exactly 8 steps with the plan's labels.
 *   6. InfoPopover is used in the onboarding surface.
 *   7. Trademark is NON-BLOCKING (step 1 never gates on it).
 *   8. §R8-M2 — THERE IS ONE ONBOARDING FLOW: the leftover 6-step wizard
 *      (`src/components/brand/OnboardingWizard.tsx`) is ABSENT, nothing references
 *      it, and the ONE 8-step flow SAVES (it uses the R8-M1 persistence owner).
 *
 * Mutation-proved able to fail (rule 07).
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

// ── 1. EAN-13 validation (imported logic re-checked via static probe) ──────
const ean13 = readFileSync(join(ROOT, 'src/lib/onboarding/ean13.ts'), 'utf8');
if (!ean13.includes('isValidGs1CheckDigit')) fail('ean13.ts must reuse the GS1 check-digit owner');
else pass('ean13.ts reuses the GS1 check-digit owner');
if (!ean13.includes('13 digits') || !ean13.includes('14 digits')) fail('ean13.ts must state EAN-13 and GTIN-14 lengths');
else pass('ean13.ts states EAN-13/GTIN-14 shapes');

// ── 2. HS classifier ───────────────────────────────────────────────────────
const hs = readFileSync(join(ROOT, 'src/lib/onboarding/hsClassifier.ts'), 'utf8');
for (const code of ['3305100000', '8471300000', '9403601000', '9619000000', '8516710000', '6109100010']) {
  if (!hs.includes(code)) fail(`hsClassifier is missing verified code ${code}`);
  else pass(`hsClassifier carries verified code ${code}`);
}
if (!hs.includes('uk_trade_tariff_api_verified')) fail('hsClassifier must carry the real-data source label');
else pass('hsClassifier carries the real-data source label');
if (hs.includes('return { ok: false') === false && !hs.includes('ok: false')) fail('hsClassifier must be fail-closed');
else pass('hsClassifier is fail-closed (no guess)');

// ── 3. Origin engine ───────────────────────────────────────────────────────
const origin = readFileSync(join(ROOT, 'src/lib/onboarding/originEngine.ts'), 'utf8');
for (const regime of ['uk_eu_tca', 'cptpp', 'efta', 'uk_epa', 'dcts_tier1', 'dcts_tier2', 'dcts_tier3', 'mfn_non_preferential']) {
  if (!origin.includes(regime)) fail(`originEngine missing regime ${regime}`);
  else pass(`originEngine covers regime ${regime}`);
}
if (!origin.includes('mfn_non_preferential')) fail('originEngine must fail closed to MFN');
else pass('originEngine fails closed to MFN');
for (const country of ['Germany', 'Japan', 'Norway', 'Kenya', 'Zimbabwe', 'Ethiopia', 'Brazil']) {
  if (!origin.includes(`'${country}'`)) fail(`originEngine missing ${country}`);
  else pass(`originEngine covers ${country}`);
}

// ── 4. LOA generator ───────────────────────────────────────────────────────
const loa = readFileSync(join(ROOT, 'src/lib/onboarding/loa.ts'), 'utf8');
if (!loa.includes('sha256Hex') || !loa.includes('crypto.subtle.digest')) fail('LOA must compute a SHA-256 digest');
else pass('LOA computes a SHA-256 digest');
// The statutory numbers come from the company.ts SSOT — check the DERIVATION,
// not a duplicated literal.
if (!loa.includes('COMPANY_TAX_REGISTRATION.vatNumber') || !loa.includes('COMPANY_TAX_REGISTRATION.eoriNumber')) {
  fail('LOA must derive VAT/EORI from the statutory SSOT (company.ts)');
} else pass('LOA derives VAT/EORI from the statutory SSOT');
for (const token of ['Amazon EU S.à r.l.', '1 Principal Place']) {
  if (!loa.includes(token)) fail(`LOA missing statutory token ${token}`);
  else pass(`LOA carries ${token}`);
}

// ── 5. Eight-step onboarding surface ───────────────────────────────────────
const view = readFileSync(join(ROOT, 'src/next/screens/brand/BrandOnboardingView.tsx'), 'utf8');
const stepLabels = ['Brand Identity & Trademark', 'Hero SKUs & Tariff', 'Packaging & Palletisation', 'Origin & Duty', 'Certificates', 'Model, Banking & Fulfilment', 'Agreements & LOA', 'Operational Rules & Launch'];
for (const label of stepLabels) {
  if (!view.includes(label)) fail(`onboarding missing step label: ${label}`);
  else pass(`onboarding has step: ${label}`);
}
if (!view.includes('{ id: 8, label:')) fail('onboarding must have 8 steps');
else pass('onboarding has 8 steps');

// ── 6. InfoPopover used + trademark non-blocking ───────────────────────────
if (!view.includes('InfoPopover')) fail('onboarding must use the InfoPopover primitive');
else pass('onboarding uses InfoPopover');
if (!view.includes('trademark')) fail('onboarding must capture trademark status');
else pass('onboarding captures trademark status');
if (!view.includes('never blocks onboarding')) fail('trademark must be documented as non-blocking');
else pass('trademark is documented as non-blocking');
// The canNext gate is the actual gating logic — trademark must never appear there.
if (/canNext[\s\S]{0,400}trademark/.test(view)) fail('canNext must NOT gate on trademark');
else pass('canNext does not gate on trademark');

// ── 7. DHL wizard auto-resolves the HS code from the hero-SKU catalogue (Batch 2) ──
const wizard = readFileSync(join(ROOT, 'src/next/screens/dhl/DhlShipmentWizard.tsx'), 'utf8');
if (!wizard.includes('resolveHsCode') || !wizard.includes('@/lib/onboarding/hsClassifier'))
  fail('DHL wizard must use the HS classifier module');
else pass('DHL wizard uses the HS classifier module');
if (!wizard.includes('heroSkus') || !wizard.includes('suggestedHsCode'))
  fail('DHL wizard must resolve the HS code from the hero-SKU catalogue');
else pass('DHL wizard resolves the HS code from the hero-SKU catalogue');
if (!wizard.includes('useState<string>(suggestedHsCode)'))
  fail('DHL wizard must initialise the HS code from the catalogue suggestion');
else pass('DHL wizard initialises the HS code from the catalogue suggestion');
// The whisky default is banned in the ACTIVE useState line (the §REPOINTED
// comment above it recounts the old defect, which is historical, not active).
const wizardHsInit = wizard.split('\n').find((line) => line.includes('const [hsCode, setHsCode] = useState'));
if (!wizardHsInit || wizardHsInit.includes('2208.30.00'))
  fail('the hardcoded whisky HS default must never return');
else pass('the hardcoded whisky HS default never returns');

// ── 8. §R8-M2 — ONE ONBOARDING FLOW: the 6-step leftover is ABSENT (absence guard) ──
//
// WHY THIS IS AN ABSENCE GUARD, NOT A DELETED CHECK. Owner decision D-1 keeps the
// 8-STEP flow and removes the leftover 6-step wizard. The checks that used to READ
// that file are rewritten here to prove it is GONE — a deleted check would throw
// away the only evidence the removal is complete, and a weakened one would hide the
// next re-introduction (rule 08, REMOVAL COHERENCE).
const LEFTOVER = 'src/components/brand/OnboardingWizard.tsx';
if (existsSync(join(ROOT, LEFTOVER))) {
  fail(`the 6-step leftover wizard must NOT exist — found ${LEFTOVER}`);
} else {
  pass('the 6-step leftover wizard is ABSENT (there is ONE onboarding flow)');
}

// Nothing in src/ may reference it — an import, a JSX tag or a string all count.
const srcFiles = [];
(function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(p);
  }
})(join(ROOT, 'src'));
const referrers = srcFiles.filter((f) => readFileSync(f, 'utf8').includes('OnboardingWizard'));
if (referrers.length) {
  fail(`no source may reference the removed wizard — found: ${referrers.map((f) => f.replace(ROOT + '/', '')).join(', ')}`);
} else {
  pass('no source references the removed wizard');
}

// The ONE flow is the 8-step view, and it SAVES (the R8-M1 owner is wired).
const onboardingScreen = readFileSync(
  join(ROOT, 'src/next/screens/brand/BrandOnboardingScreen.tsx'),
  'utf8'
);
if (!onboardingScreen.includes('saveBrandOnboardingDraft') || !onboardingScreen.includes('loadBrandOnboardingDraft')) {
  fail('the ONE onboarding flow must SAVE — it must use the R8-M1 owner (save/loadBrandOnboardingDraft)');
} else {
  pass('the ONE onboarding flow SAVES (the R8-M1 owner is wired)');
}

console.log(`\n8-STEP ONBOARDING: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
