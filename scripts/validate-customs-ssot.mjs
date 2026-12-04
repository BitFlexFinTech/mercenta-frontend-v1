#!/usr/bin/env node
/**
 * §MILESTONE A — CUSTOMS STATUTORY SSOT (Batch 1).
 *
 * Asserts Mercenta's customs identity is DERIVED from the statutory SSOT
 * (src/config/company.ts) and that no placeholder or hardcoded whisky HS
 * fallback survives anywhere in src/.
 *
 * The defect this guards: src/config/customs.ts used to ship
 * 'GB-EORI-PENDING-REGISTRATION' / 'GB-VAT-PENDING-REGISTRATION' /
 * "Distribution Hub, Northampton", and DhlShipmentWizard defaulted every
 * customs invoice to the whisky tariff code '2208.30.00'.
 *
 * Mutation-proved able to fail (each check fails if the defect returns).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SRC = join(ROOT, 'src');

let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

// 1. customs.ts derives from company.ts (no duplicated literal values).
const customsSrc = readFileSync(join(SRC, 'config/customs.ts'), 'utf8');
const companySrc = readFileSync(join(SRC, 'config/company.ts'), 'utf8');

if (!customsSrc.includes("from './company'")) {
  fail('customs.ts must import the statutory SSOT from ./company');
} else pass('customs.ts imports the statutory SSOT (company.ts)');

// The STATUTORY LITERALS live in company.ts (the SSOT), not in customs.ts.
if (!companySrc.includes("eoriNumber:'GB532445309000'")) {
  fail("company.ts is missing the real EORI GB532445309000");
} else pass('company.ts carries EORI GB532445309000 (the SSOT literal)');

if (!companySrc.includes("vatNumber:'GB532445309'")) {
  fail('company.ts is missing the real VAT GB532445309');
} else pass('company.ts carries VAT GB532445309 (the SSOT literal)');

if (!companySrc.includes('128 City Road, London, United Kingdom, EC1V 2NX')) {
  fail('company.ts is missing the registered office 128 City Road, London EC1V 2NX');
} else pass('company.ts carries the registered office 128 City Road, London EC1V 2NX');

// customs.ts DERIVES from the SSOT — it must reference the SSOT members.
if (!customsSrc.includes('COMPANY_TAX_REGISTRATION.eoriNumber')) {
  fail('customs.ts MERCENTA_EORI must be derived (COMPANY_TAX_REGISTRATION.eoriNumber)');
} else pass('customs.ts MERCENTA_EORI is derived from the SSOT');

if (!customsSrc.includes('COMPANY_TAX_REGISTRATION.vatNumber')) {
  fail('customs.ts MERCENTA_VAT must be derived (COMPANY_TAX_REGISTRATION.vatNumber)');
} else pass('customs.ts MERCENTA_VAT is derived from the SSOT');

if (
  !customsSrc.includes('COMPANY_REGISTRATION.legalName') ||
  !customsSrc.includes('COMPANY_REGISTRATION.registrar.registeredOfficeAddress')
) {
  fail('customs.ts registered address must be derived from COMPANY_REGISTRATION');
} else pass('customs.ts registered address derives from COMPANY_REGISTRATION (legal name + office)');

// 2. No placeholder string survives anywhere in src/ outside customs.ts's
//    historical §REPOINTED comment (the comment records the old values).
const srcFiles = walk(SRC);
let placeholderHits = 0;
for (const f of srcFiles) {
  const txt = readFileSync(f, 'utf8');
  if (!txt.includes('PENDING-REGISTRATION') && !txt.includes('Distribution Hub, Northampton')) continue;
  // Allow only the documented historical comment inside customs.ts.
  const isHistoricalComment =
    f.endsWith('config/customs.ts') &&
    /GB-EORI-PENDING-REGISTRATION.*are gone everywhere/s.test(txt);
  if (!isHistoricalComment) {
    placeholderHits++;
    fail(`placeholder string found in ${f.replace(SRC, 'src')}`);
  }
}
if (placeholderHits === 0) pass('no live placeholder EORI/VAT/address string anywhere in src/');

// 3. No hardcoded whisky HS default survives in DhlShipmentWizard.
//    §MILESTONE B — the field now AUTO-RESOLVES from the hero-SKU catalogue
//    (Batch 2), so the guard is repointed: it must reference the suggestion
//    and must NEVER carry the whisky code. (The onboarding validator §7 also
//    pins the auto-resolution and asserts the whisky literal never returns.)
const wizard = readFileSync(join(SRC, 'next/screens/dhl/DhlShipmentWizard.tsx'), 'utf8');
const hsCodeLine = wizard.split('\n').find((line) => line.includes('const [hsCode, setHsCode] = useState'));
if (!hsCodeLine) {
  fail('DhlShipmentWizard hsCode useState line not found');
} else if (hsCodeLine.includes('2208.30.00')) {
  fail('DhlShipmentWizard hsCode must NEVER default to the whisky code 2208.30.00');
} else if (!hsCodeLine.includes('suggestedHsCode')) {
  fail(`DhlShipmentWizard hsCode must auto-resolve from the catalogue (found: ${hsCodeLine.trim()})`);
} else pass('DhlShipmentWizard hsCode auto-resolves from the catalogue (no hardcoded whisky default)');

// 4. The statutory values are exactly right — full-string in the SSOT.
const eoriMatch = companySrc.match(/eoriNumber:'([^']+)'/);
const vatMatch = companySrc.match(/vatNumber:'([^']+)'/);
if (!eoriMatch || eoriMatch[1] !== 'GB532445309000') fail('company.ts EORI is not exactly GB532445309000');
else pass('company.ts EORI === GB532445309000');
if (!vatMatch || vatMatch[1] !== 'GB532445309') fail('company.ts VAT is not exactly GB532445309');
else pass('company.ts VAT === GB532445309');

console.log(`\nCUSTOMS SSOT: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
