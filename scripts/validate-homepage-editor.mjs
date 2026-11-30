#!/usr/bin/env node
/**
 * §12 HOMEPAGE-EDITOR GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IT USED TO ASSERT. That the PUBLIC homepage was driven by an editable content model and
 * that the editor pipeline worked end to end: it server-rendered `src/components/marketing/Home.tsx`
 * from `DEFAULT_HOMEPAGE_CONTENT`, asserted an edited heading reached the rendered page, asserted
 * the wording lint blocked a banned-term edit, and asserted the draft/publish flow in
 * `src/data/api.ts` promoted a draft to live.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store, and with it the
 * public homepage, its content model (`src/config/homepageContent.ts`), its design catalogue, the
 * admin Homepage Editor and the draft/publish data layer. There is nothing here left to render or
 * edit, so the old assertions are INVERTED below and each NAMES what it pins.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   N0  NON-VACUITY. The platform sources this gate reads are present and non-trivial, and every
 *       path it expects gone really is gone (a check that finds nothing is a FAILURE, rule 10 §5).
 *   N1  THE ABSENCE GUARD PROPER: the homepage, its content model, its editor and the CMS data
 *       layer are absent.
 *   N2  WHAT SURVIVED: the outward-wording safety lib still exists — the wording rules are a
 *       platform concern and did not leave with the page that used to display them.
 *   N3  ZERO NETWORK (the project's validation convention).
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

/** The shop-front pieces this gate used to render and assert. */
const REMOVED = [
  'src/components/marketing/Home.tsx',
  'src/config/homepageContent.ts',
  'src/config/homepageDesign.ts',
  'src/components/admin/HomepageEditor.tsx',
];

console.log('§12 HOMEPAGE-EDITOR GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── N0 — non-vacuity ────────────────────────────────────────────────────────────────── */
const wording = readIfPresent('src/lib/discovery/wordingSafety.ts');
const typesSrc = readIfPresent('src/types.ts');
test(
  'N0a the platform sources this gate reads are present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof wording === 'string' && wording.length > 500 && typeof typesSrc === 'string' && typesSrc.length > 5000,
  `wordingSafety=${typeof wording === 'string' ? `${wording.length}B` : 'MISSING'} · types=${typeof typesSrc === 'string' ? `${typesSrc.length}B` : 'MISSING'}`
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'N0b every path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── N1 — the absence guard proper ───────────────────────────────────────────────────── */
test('N1a the public homepage is gone', !existsSync(join(ROOT, 'src/components/marketing/Home.tsx')));
test('N1b the homepage content model is gone', !existsSync(join(ROOT, 'src/config/homepageContent.ts')));
test('N1c the homepage design catalogue is gone', !existsSync(join(ROOT, 'src/config/homepageDesign.ts')));
test('N1d the admin Homepage Editor is gone', !existsSync(join(ROOT, 'src/components/admin/HomepageEditor.tsx')));
test(
  'N1e the CMS draft/publish data layer is gone from the api module',
  (() => {
    const api = readIfPresent('src/data/api.ts');
    if (typeof api !== 'string') return false;
    return (
      !/fetchHomepageContent\s*\(/.test(api) &&
      !/publishHomepageContent\s*\(/.test(api) &&
      !/saveHomepageDraft\s*\(/.test(api)
    );
  })()
);
test(
  'N1f the whole marketing tree is gone',
  !existsSync(join(ROOT, 'src/components/marketing')),
  'src/components/marketing'
);

/* ── N2 — what survived ─────────────────────────────────────────────────────────────── */
test(
  'N2 the outward-wording safety lib SURVIVES (the wording rules are a platform concern)',
  typeof wording === 'string' && /lintOutwardWording/.test(wording)
);

/* ── N3 — zero network ──────────────────────────────────────────────────────────────── */
test('N3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`HOMEPAGE_EDITOR_VALIDATION_PASS — ${checks} assertions; the public homepage, its content model and its editor are ABSENT from this store (§PHASE A3-2b)`);
  process.exit(0);
}
console.error(`HOMEPAGE_EDITOR_VALIDATION_FAIL (${failures})`);
process.exit(1);
