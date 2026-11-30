#!/usr/bin/env node
/**
 * §PUBLIC NAVIGATION GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IT USED TO ASSERT. That every PUBLIC menu and footer link reached a real page. The live
 * site had once carried 27 menu links that went nowhere — `PUBLIC_NAV` declared page ids with no
 * entry in `PUBLIC_CONTENT_PAGES`, so the page rendered BLANK and nothing caught it. The gate
 * parsed `PUBLIC_LINK` / `PUBLIC_NAV` / `PUBLIC_FOOTER_COLUMNS` out of
 * `src/config/positioning.ts` and proved every link resolved into `src/config/publicPages.ts` and
 * `src/lib/seo/publicRoutes.ts`.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the whole shop-front from this store: the public
 * navigation (positioning §12–§14), the content model (`publicPages.ts`), the route registry
 * (`publicRoutes.ts`), the category guides and the pages themselves. A menu link cannot point at a
 * page that does not exist when there is no menu, so the old assertions are INVERTED below and
 * each NAMES what it pins.
 *
 * NOTE (rule 10 — a describer must match reality). The 27 broken links were fixed in the
 * SHOP-FRONT store, where those pages now live and where this gate still runs. Here the surface is
 * gone, so the honest statement is "absent", never "reachable".
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   L0  NON-VACUITY. The platform owner this gate reads is present and non-trivial, and every path
 *       it expects gone really is gone (a check that finds nothing is a FAILURE, rule 10 §5).
 *   L1  THE ABSENCE GUARD PROPER: the public nav/route/content owners and the marketing tree are
 *       absent, and `positioning.ts` declares no public navigation.
 *   L2  WHAT SURVIVED: `positioning.ts` still owns the message the compliance surfaces read.
 *   L3  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readIfPresent = (rel) => {
  const abs = join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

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

const REMOVED = [
  'src/config/publicPages.ts',
  'src/lib/seo/publicRoutes.ts',
  'src/config/categoryGuides.ts',
  'src/components/marketing/PublicNav.tsx',
  'src/components/marketing/PublicFooter.tsx',
];
const POSITIONING = readIfPresent('src/config/positioning.ts');
const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const CODE_POSITIONING = typeof POSITIONING === 'string' ? stripComments(POSITIONING) : '';

console.log('§PUBLIC NAVIGATION GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── L0 — non-vacuity ─────────────────────────────────────────────────────────────── */
test(
  'L0a the platform owner this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof POSITIONING === 'string' && POSITIONING.length > 4000,
  typeof POSITIONING === 'string' ? `${POSITIONING.length}B` : 'MISSING'
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'L0b every path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── L1 — the absence guard proper ───────────────────────────────────────────────── */
test('L1a the public content model is gone', !existsSync(join(ROOT, 'src/config/publicPages.ts')));
test('L1b the public route registry is gone', !existsSync(join(ROOT, 'src/lib/seo/publicRoutes.ts')));
test('L1c the category-guide owner is gone', !existsSync(join(ROOT, 'src/config/categoryGuides.ts')));
test(
  'L1d the public navigation and footer components are gone',
  !existsSync(join(ROOT, 'src/components/marketing/PublicNav.tsx')) &&
    !existsSync(join(ROOT, 'src/components/marketing/PublicFooter.tsx'))
);
test(
  'L1e positioning.ts declares NO public navigation (PUBLIC_LINK / PUBLIC_NAV / PUBLIC_FOOTER_COLUMNS / Platform Tools absent from CODE)',
  CODE_POSITIONING.length > 0 &&
    !/PUBLIC_LINK\b/.test(CODE_POSITIONING) &&
    !/PUBLIC_NAV\b/.test(CODE_POSITIONING) &&
    !/PUBLIC_FOOTER_COLUMNS\b/.test(CODE_POSITIONING) &&
    !/label:\s*'Platform Tools'/.test(CODE_POSITIONING)
);
test('L1f the whole `src/components/marketing/` tree is gone', !existsSync(join(ROOT, 'src/components/marketing')));

/* ── L2 — what survived ──────────────────────────────────────────────────────────── */
test(
  'L2 the positioning owner survives and still carries the message the compliance surfaces read',
  typeof POSITIONING === 'string' &&
    /PUBLIC_CLAIM_RED_LINE_FAMILIES/.test(POSITIONING) &&
    statSync(join(ROOT, 'src/config/positioning.ts')).size > 8000
);

/* ── L3 — zero network ──────────────────────────────────────────────────────────── */
test('L3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`PUBLIC_LINKS_PASS — ${checks} assertions; the public navigation and its page owners are ABSENT from this store (§PHASE A3-2b), not reachable`);
  process.exit(0);
}
console.error(`PUBLIC_LINKS_FAIL — ${checks} assertions, ${failures} failure(s)`);
process.exit(1);
