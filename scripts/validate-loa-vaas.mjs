#!/usr/bin/env node
/**
 * LOA + VaaS AGREEMENT VALIDATOR (W5) - proves the clean Amazon LOA stays free
 * of ANY commercial terms (fees, pricing, retainers, revenue share, £1,500),
 * that the Amazon LOA carries the trademark field + Brand Registry roles, and
 * that the separate Internal VaaS & Onboarding Agreement carries the £1,500
 * launch fee, the committed monthly Amazon Ads budget tiers, and the
 * "[To be confirmed]" retainer/success-fee rows. Also pins the Step-7 wiring
 * (monthly ads budget selector + trademark routing).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const loa = readFileSync(join(ROOT, 'src/lib/onboarding/loa.ts'), 'utf8');
const vaas = readFileSync(join(ROOT, 'src/lib/onboarding/vaasAgreement.ts'), 'utf8');
const view = readFileSync(join(ROOT, 'src/next/screens/brand/BrandOnboardingView.tsx'), 'utf8');

// 1. Clean Amazon LOA: no commercial terms in the letter body.
const banned = ['£', 'retainer', 'revenue share', 'revenue-share', 'fee of', '£1,500'];
const textBlock = loa.split('const text = [')[1] ?? '';
let bad = banned.filter((b) => textBlock.toLowerCase().includes(b.toLowerCase()));
if (bad.length === 0) pass('LOA letter body carries no commercial terms (£, retainer, revenue share)');
else fail(`LOA letter body must be free of commercial terms: ${bad.join(', ')}`);

// 2. LOA carries Amazon Brand Registry + trademark field + pending trademark wording.
for (const token of ['Amazon Brand Registry', 'trademarkWordMark', 'trademarkNumber', 'trademarkPending', 'UKIPO Application Pending — Filed via Authorized Representative']) {
  if (loa.includes(token)) pass(`LOA carries: ${token}`);
  else fail(`LOA missing: ${token}`);
}

// 3. VaaS Agreement carries launch fee, ad tiers, [To be confirmed] rows.
if (vaas.includes('£1,500')) pass('VaaS agreement carries the £1,500 launch fee');
else fail('VaaS agreement missing the £1,500 launch fee');
for (const t of ['£1,000/mo', '£2,500/mo', '£5,000+/mo']) {
  if (vaas.includes(t)) pass(`VaaS agreement has ad tier ${t}`);
  else fail(`VaaS agreement missing ad tier ${t}`);
}
if (vaas.includes('[To be confirmed]')) pass('VaaS agreement marks retainer/success-fee as [To be confirmed]');
else fail('VaaS agreement must not fabricate retainer / success-fee numbers');
for (const t of ['buildVaaSAgreementText', 'buildVaaSAgreementHtml']) {
  if (vaas.includes(t)) pass(`VaaS agreement exports ${t}`);
  else fail(`VaaS agreement missing export ${t}`);
}

// 4. Step 7 wiring: monthly ads budget selector + trademark routing + trademarkPending pass-through.
for (const t of ['monthlyAdBudgetTier', 'MONTHLY_AD_TIERS', 'trademarkRoute', "trademarkPending: trademarkRoute === 'needs'"]) {
  if (view.includes(t)) pass(`Step 7 wires: ${t}`);
  else fail(`Step 7 missing: ${t}`);
}

console.log(`\nLOA_VAAS: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);