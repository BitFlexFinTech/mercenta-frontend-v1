#!/usr/bin/env node
/**
 * §DATA INVENTORY GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IT USED TO ASSERT. That Mercenta's personal-data register had ONE owner
 * (`src/config/dataProcessing.ts`): the categories of data held, who it is shared with, the legal
 * sign-off state — and that the PUBLIC privacy policy READ that owner rather than retyping it
 * (so the policy and the register could not drift apart).
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store. The public
 * privacy policy went, and `src/config/dataProcessing.ts` — whose ONLY reader was that page —
 * became unreferenced and was removed by the project's own dead-code check. (Its former check
 * crashed with ENOENT: a crash is not a verdict.) The old assertions are INVERTED below.
 *
 * NOTE FOR THE PRODUCT (rule 10 — a describer must match reality). Publishing a privacy policy and
 * a data register is a REAL obligation the platform still owes, and it is NOT lost here: the
 * shop-front store holds both, and the platform's own live data is declared where it actually
 * lives — the Supabase schema. T2 below pins that the schema is present, so the honest statement
 * is "the register for the public page is gone", never "Mercenta holds no personal data".
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   D0  NON-VACUITY. The platform source this gate reads is present and non-trivial; a check that
 *       reads nothing is a FAILURE (rule 10 §5).
 *   D1  THE ABSENCE GUARD PROPER: the public policy and its register are absent.
 *   D2  WHAT SURVIVED: the platform's Supabase schema (where the platform's own live data is
 *       declared) is present and non-empty.
 *   D3  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks += 1;
  console.log(`${ok ? '\u2713' : '\u2717'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const readIfPresent = (rel) => {
  const abs = join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

const REMOVED = [
  'src/config/dataProcessing.ts',
  'src/components/marketing/PrivacyPolicy.tsx',
  'src/components/marketing/TermsOfService.tsx',
];

console.log('§DATA INVENTORY GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── D0 — non-vacuity ──────────────────────────────────────────────────────────────── */
const typesSrc = readIfPresent('src/types.ts');
test(
  'D0a the platform source this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof typesSrc === 'string' && typesSrc.length > 5000,
  typeof typesSrc === 'string' ? `${typesSrc.length}B` : 'MISSING'
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'D0b every path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── D1 — the absence guard proper ─────────────────────────────────────────────────── */
test('D1a the public data-processing register is gone', !existsSync(join(ROOT, REMOVED[0])));
test('D1b the public privacy policy is gone', !existsSync(join(ROOT, REMOVED[1])));
test('D1c the public terms of service are gone', !existsSync(join(ROOT, REMOVED[2])));

/* ── D2 — what survived: the platform's own schema ────────────────────────────────── */
const migrationsDir = join(ROOT, 'supabase/migrations');
const migrations = existsSync(migrationsDir)
  ? readdirSync(migrationsDir).filter((f) => f.endsWith('.sql'))
  : [];
test(
  'D2 the platform’s Supabase schema is present (its own live data is declared there, not in the removed public register)',
  migrations.length > 0,
  `${migrations.length} migration file(s)`
);

/* ── D3 — zero network ────────────────────────────────────────────────────────────── */
test('D3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`DATA_INVENTORY_VALIDATION PASS — ${checks} assertions; the public policy and its register are ABSENT from this store (§PHASE A3-2b); the platform’s own schema is present`);
  process.exit(0);
}
console.error(`DATA_INVENTORY_VALIDATION_FAIL (${failures})`);
process.exit(1);
