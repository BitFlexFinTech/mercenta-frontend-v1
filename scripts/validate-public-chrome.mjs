#!/usr/bin/env node
/**
 * §PUBLIC CHROME GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════
 * §DEFECT FIXED IN THIS REWRITE — THIS GATE WAS INSPECTING THE WRONG PROJECT.
 * ═══════════════════════════════════════════════════════════════════════════════════════
 * Its root was a HARDCODED absolute path — `const ROOT = '/Users/tadii/Desktop/1. Mercenta'` —
 * which is the SHOP-FRONT store, not the store this file lives in. Run in the platform store
 * it therefore read the shop-front's `src/components/marketing/` tree and reported on a project
 * it does not belong to; it passed for THAT reason, not because this store's public chrome was
 * healthy. That is the class of defect rule 09 names (a check must inspect the project it lives
 * in) and rule 07 (a defect found is fixed at its source, never merely reported). `ROOT` now
 * derives from THIS file's own location, and C2 below fails if the hardcoded path returns.
 *
 * WHAT IT USED TO ASSERT. That the public navigation/footer chrome behaved: it walked every file
 * under `src/components/marketing/` and asserted the footer's behaviour and the nav link set.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store, so there is no
 * public chrome here to assert. The old assertions are INVERTED below, and each NAMES what it
 * pins, so a silent re-introduction is caught as loudly as a silent deletion was.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   C0  NON-VACUITY. The platform source this gate reads is present and non-trivial; a check
 *       that finds nothing is a FAILURE (rule 10 §5).
 *   C1  THE ABSENCE GUARD PROPER: the public chrome tree and its components are absent.
 *   C2  THE FIXED DEFECT CANNOT RETURN: this file no longer names another project's path, and
 *       its root really is this store's own directory.
 *   C3  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SELF = fileURLToPath(import.meta.url);
const MARKETING = join(ROOT, 'src/components/marketing');

let failures = 0;
let assertions = 0;
const test = (name, ok, detail) => {
  assertions += 1;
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

console.log('§PUBLIC CHROME GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── C0 — non-vacuity ─────────────────────────────────────────────────────────────────── */
const platformAnchor = readIfPresent('src/config/brand.ts');
test(
  'C0a the platform source this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof platformAnchor === 'string' && platformAnchor.length > 100,
  typeof platformAnchor === 'string' ? `${platformAnchor.length}B` : 'MISSING'
);
test(
  'C0b the marketing tree this gate used to walk is really absent (the premise of the guard)',
  !existsSync(MARKETING)
);

/* ── C1 — the absence guard proper ────────────────────────────────────────────────────── */
test('C1a the public chrome tree is gone', !existsSync(MARKETING));
test('C1b the public footer component is gone', !existsSync(join(MARKETING, 'PublicFooter.tsx')));
test('C1c the public nav component is gone', !existsSync(join(MARKETING, 'PublicNav.tsx')));
test(
  'C1d the surviving owner declares no public navigation or footer',
  (() => {
    const src = readIfPresent('src/config/positioning.ts');
    if (typeof src !== 'string') return false;
    return !/PUBLIC_LINK\b/.test(src) && !/PUBLIC_NAV\b/.test(src) && !/<PublicFooter\b/.test(src);
  })()
);

/* ── C2 — the fixed defect cannot return ──────────────────────────────────────────────── */
const selfCode = readFileSync(SELF, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\/\/[^\n]*/g, '');
test(
  'C2a this gate no longer names another project’s path (the fixed defect cannot return)',
  !/Desktop\/1\. Mercenta/.test(selfCode)
);
test(
  'C2b the root is this store’s own directory (it holds this store’s package.json)',
  existsSync(join(ROOT, 'package.json')) && statSync(join(ROOT, 'package.json')).size > 200
);

/* ── C3 — zero network ────────────────────────────────────────────────────────────────── */
test('C3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(
    `PUBLIC_CHROME_PASS — ${assertions} assertions; the public chrome is ABSENT from this store (removed by §PHASE A3-2b), and the gate reads THIS store’s own tree`
  );
  process.exit(0);
}
console.error(`PUBLIC_CHROME_FAIL — ${assertions} assertions, ${failures} failure(s)`);
process.exit(1);
