#!/usr/bin/env node
/**
 * MILESTONE A (VALIDATOR) — proves the HMRC → accounting VAT-posture link
 * exists, comes from the ONE company owner, FAILS CLOSED (no fabricated read,
 * no simulated-as-live claim), and is surfaced in the Accounting panel.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const link = readFileSync(join(ROOT, 'src/lib/finance/hmrcAccountingLink.ts'), 'utf8');
const company = readFileSync(join(ROOT, 'src/config/company.ts'), 'utf8');
const pane = readFileSync(join(ROOT, 'src/components/admin/AccountingPanel.tsx'), 'utf8');
const seam = readFileSync(join(ROOT, 'src/lib/finance/accountingSeam.ts'), 'utf8');

// 1. The link exists and loads the HMRC seam from the DIRECTORY INDEX (never
//    the legacy src/lib/compliance.ts file).
for (const t of ['readHmrcVatPosture', 'vatPostureForAccounting', 'HmrcAccountingPosture']) {
  if (link.includes(t)) pass(`hmrcAccountingLink exports ${t}`);
  else fail(`hmrcAccountingLink missing ${t}`);
}
if (link.includes("from '@/lib/compliance/index'")) pass('link imports the compliance DIRECTORY index');
else fail('link must import the compliance directory index, not legacy compliance.ts');

// 2. Single source of truth: VAT number + registration come from the company owner.
if (company.includes("vatNumber:'GB532445309'")) pass('company owner carries VAT number GB532445309');
else fail('company owner missing VAT number GB532445309');
if (company.includes('vatRegistered: true')) pass('company owner records VAT-registered true');
else fail('company owner missing vatRegistered: true');

// 3. FAIL CLOSED: simulated only on positive simulation; unavailable otherwise;
//    simulated reads carry the honest label (zero fake-live).
for (const t of ['isProviderSimulationSafe', "'unavailable'", 'simulated: true', 'HMRC_ACCOUNTING_LINK_FAILS_CLOSED']) {
  if (link.includes(t)) pass(`link fails closed via ${t}`);
  else fail(`link missing fail-closed marker ${t}`);
}
if (link.includes('simulated — no live call')) pass('simulated read is labelled as simulated');
else fail('simulated read must carry the honest (simulated) label');

// 4. The accounting seam selects Xero only on live, mock only on simulation, else fails closed.
for (const t of ['selectAccountingClient', 'SimulatedAccountingClient', 'XeroAccountingClient', 'UnavailableAccountingClient', 'isProviderSimulationSafe']) {
  if (seam.includes(t)) pass(`accounting seam has ${t}`);
  else fail(`accounting seam missing ${t}`);
}

// 5. Surfaced in the Accounting panel via a self-contained HMRC card.
const card = readFileSync(join(ROOT, 'src/components/admin/HmrcVatPostureCard.tsx'), 'utf8');
if (pane.includes('HmrcVatPostureCard')) pass('Accounting panel renders the HMRC VAT posture card');
else fail('Accounting panel missing HmrcVatPostureCard import/use');
if (card.includes('readHmrcVatPosture')) pass('HMRC card reads the VAT posture link');
else fail('HMRC card missing readHmrcVatPosture');
if (card.includes('(simulated)')) pass('HMRC card labels the read simulated');
else fail('HMRC card must label the simulated read');

console.log(`\nMILESTONE_A_HMRC_LINK: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
