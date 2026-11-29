#!/usr/bin/env node
/**
 * §PHASE 11 CATEGORY-GUIDES GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT IT USED TO ASSERT. That the TEN public category pages were complete and consistent: the
 * category owner (`src/config/categoryGuides.ts`), the older content model
 * (`src/config/publicPages.ts`), the image owner (`src/config/homepageImagery.ts`), the Lovable
 * copy (`src/content/mercenta.ts`), the renderer (`src/components/marketing/CategoryPage.tsx`), the
 * shared content-page renderer, the public footer and the sitemap all had to agree — because an
 * eleventh category added to one place but not another would render a page with no address, or an
 * address with no content, and nothing else would catch it.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`). Rule 08: "A check that
 * asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never deleted, never weakened."
 * §PHASE A3-2b removed the shop-front from this store, so every owner above (and the pages) is
 * gone; the only thing this gate read that SURVIVES is `src/types.ts`. The old assertions are
 * INVERTED below, and each NAMES what it pins.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   G0 NON-VACUITY. The surviving source this gate reads is present and non-trivial; a check that
 *      finds nothing is a FAILURE (rule 10 §5).
 *   G1 THE ABSENCE GUARD PROPER: the category owner, the content model, the imagery owner, the
 *      Lovable copy, the category renderer and the whole marketing tree are absent.
 *   G2 WHAT SURVIVED: `src/types.ts` still declares `APPROVED_CATEGORIES` — the TEN approved
 *      Amazon UK categories are a PLATFORM rule (the merchant may only work in them) and did NOT
 *      leave with the pages that displayed them.
 *   G3 ZERO NETWORK (the project's validation convention).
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

/** Every owner the category-page gate used to reconcile. */
const REMOVED = [
  'src/config/categoryGuides.ts',
  'src/config/publicPages.ts',
  'src/config/homepageImagery.ts',
  'src/content/mercenta.ts',
  'src/components/marketing/CategoryPage.tsx',
  'src/components/marketing/PublicContentPage.tsx',
  'src/components/marketing/PublicFooter.tsx',
  'src/lib/seo/publicRoutes.ts',
];

console.log('§PHASE 11 CATEGORY-GUIDES GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── G0 — non-vacuity ─────────────────────────────────────────────────────────────── */
const types = readIfPresent('src/types.ts');
test(
  'G0a the surviving platform source this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof types === 'string' && types.length > 5000,
  typeof types === 'string' ? `${types.length}B` : 'MISSING'
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'G0b every path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── G1 — the absence guard proper ───────────────────────────────────────────────── */
test('G1a the category-guide owner is gone', !existsSync(join(ROOT, REMOVED[0])), REMOVED[0]);
test('G1b the older public content model is gone', !existsSync(join(ROOT, REMOVED[1])), REMOVED[1]);
test('G1c the public imagery owner is gone', !existsSync(join(ROOT, REMOVED[2])), REMOVED[2]);
test('G1d the Lovable copy is gone', !existsSync(join(ROOT, REMOVED[3])), REMOVED[3]);
test('G1e the category page renderer is gone', !existsSync(join(ROOT, REMOVED[4])), REMOVED[4]);
test('G1f the public route registry is gone', !existsSync(join(ROOT, REMOVED[7])), REMOVED[7]);
test('G1g the whole marketing tree is gone', !existsSync(join(ROOT, 'src/components/marketing')));

/* ── G2 — what survived: the category RULE is a platform invariant ────────────────── */
test(
  'G2 src/types.ts still declares the TEN approved Amazon categories (a platform rule, not a page)',
  typeof types === 'string' && /APPROVED_CATEGORIES/.test(types) && /isApprovedCategory/.test(types)
);

/* ── G3 — zero network ──────────────────────────────────────────────────────────── */
test('G3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`CATEGORY_GUIDES_PASS — ${checks} assertions; the public category pages and their owners are ABSENT from this store (§PHASE A3-2b); the category RULE survives`);
  process.exit(0);
}
console.error(`CATEGORY_GUIDES_FAIL — ${checks} assertions, ${failures} failure(s)`);
process.exit(1);
