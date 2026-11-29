#!/usr/bin/env node
/**
 * §PUBLIC PAGE STANDARD GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT IT USED TO ASSERT. That every PUBLIC content page met Mercenta's page standard: that the
 * content model (`src/config/publicPages.ts`) and the renderer
 * (`src/components/marketing/PublicContentPage.tsx`) agreed, and that the imagery owner
 * (`src/config/homepageImagery.ts`) was respected — so a page could not ship with a missing
 * section, a stray placeholder or an unlicensed image.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`). Rule 08: "A check that
 * asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never deleted, never weakened."
 * §PHASE A3-2b removed the shop-front from this store: the content model, the renderer and the
 * imagery owner all went with it. The old assertions are INVERTED below and each NAMES what it
 * pins, so a silent re-introduction is caught as loudly as a silent deletion was.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   S0 NON-VACUITY. The platform source this gate reads is present and non-trivial; a check that
 *      finds nothing is a FAILURE (rule 10 §5).
 *   S1 THE ABSENCE GUARD PROPER: the content model, its renderer, the imagery owner and the page
 *      components are absent.
 *   S2 WHAT SURVIVED: the platform's OWN screens are still present (the standard was the shop-
 *      front's; the platform's surfaces are guarded by their own gates).
 *   S3 ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks += 1;
  console.log(`  ${ok ? '\u2713' : '\u2717'} ${name}${detail !== undefined ? ` — ${detail}` : ''}`);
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

/** The public page standard's owners and its renderer. */
const REMOVED = [
  'src/config/publicPages.ts',
  'src/config/homepageImagery.ts',
  'src/components/marketing/PublicContentPage.tsx',
];

console.log('§PUBLIC PAGE STANDARD GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── S0 — non-vacuity ─────────────────────────────────────────────────────────────── */
const anchor = readIfPresent('src/types.ts');
test(
  'S0a the platform source this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof anchor === 'string' && anchor.length > 5000,
  typeof anchor === 'string' ? `${anchor.length}B` : 'MISSING'
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'S0b every path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── S1 — the absence guard proper ───────────────────────────────────────────────── */
test('S1a the public content model is gone', !existsSync(join(ROOT, REMOVED[0])), REMOVED[0]);
test('S1b the public imagery owner is gone', !existsSync(join(ROOT, REMOVED[1])), REMOVED[1]);
test('S1c the public content-page renderer is gone', !existsSync(join(ROOT, REMOVED[2])), REMOVED[2]);
test('S1d the whole marketing tree is gone', !existsSync(join(ROOT, 'src/components/marketing')));

/* ── S2 — what survived ──────────────────────────────────────────────────────────── */
test(
  'S2 the platform’s own screens survive (the standard policed the shop-front, not the platform)',
  existsSync(join(ROOT, 'src/components/admin')) && existsSync(join(ROOT, 'src/components/layout'))
);

/* ── S3 — zero network ──────────────────────────────────────────────────────────── */
test('S3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`PUBLIC_PAGE_STANDARD_PASS — ${checks} assertions; the public content pages and their owners are ABSENT from this store (§PHASE A3-2b)`);
  process.exit(0);
}
console.error(`PUBLIC_PAGE_STANDARD_FAIL — ${checks} assertions, ${failures} failure(s)`);
process.exit(1);
