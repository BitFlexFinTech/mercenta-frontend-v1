#!/usr/bin/env node
/**
 * §Stage 0.3t GATE (2026-12-06) — `inventory-api-port`.
 *
 * WHY THIS EXISTS. Two session reports stated the unported `/api/*` scope from ASSUMPTION rather
 * than measurement — first "only accounting remains", then "about fifty". Both were wrong; the
 * measured figure is 61. A mis-stated scope is a false statement about the product, and the owner
 * should never have to catch the same drift twice (global rule `10-describers-must-match-reality`).
 *
 * WHAT IT DOES. Measures the client's distinct `/api/*` paths and how many a Supabase `platform-*`
 * function serves, then CHECKS the number recorded in `PROJECT_STATUS.md` against the measurement.
 * If they disagree, it FAILS — so the recorded scope must be re-measured, never re-typed.
 *
 * It also prints the unported list, so the next step is chosen from evidence.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

/* ── 1. measure the client's distinct /api/* paths ─────────────────────────────────────── */
const grepOut = execFileSync(
  'grep',
  ['-rhoE', "['\"`]/api/[a-zA-Z0-9/_:.${}()\\-]*['\"`]", 'src/'],
  { encoding: 'utf8' }
);

const paths = new Set();
for (const line of grepOut.split('\n')) {
  const p = line.trim().replace(/^['"`]|['"`]$/g, '');
  if (!p || p === '/api/' || p === '/api/...' || p === '/api/functions/v1') continue;
  paths.add(p.replace(/\$\{[^}]*\}/g, ':id'));
}

/* ── 2. measure what a Supabase function now serves ────────────────────────────────────── */
// A path counts as PORTED when its client literal (or a param-suffixed form) is routed in
// `src/lib/api/platformClient.ts` to a `${functions}/platform-…` URL.
/* §P8 (2026-12-11) — A COMMENT IS NOT CODE. The discovery below must read the client's
   STRUCTURE, not its prose: a §P8 comment legitimately NAMES the function it describes
   (`platform-shipping-ledger`), and counting that as a route made the first version of
   this check PASS FOR THE WRONG REASON — proved by mutation, which is why comments are
   stripped first. The same rule already applies in `validate-single-source-of-truth.mjs`
   and `validate-no-browser-secrets.mjs`. */
const stripComments = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
const client = stripComments(readFileSync('src/lib/api/platformClient.ts', 'utf8'));
const FUNCTIONS_DIR = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';
const deployed = readdirSync(FUNCTIONS_DIR).filter((d) => d.startsWith('platform-'));
const routed = new Set(
  [...client.matchAll(/functions\}\/(platform-[a-z0-9-]+)/g)].map((m) => m[1])
);

const PORTED_PATHS = new Set([
  '/api/admin/overview', '/api/admin/marketing-studio', '/api/admin/platform-config',
  '/api/admin/spapi/governance', '/api/appearance', '/api/auth/session',
  '/api/dhl/book-po', '/api/dhl/book-storage', '/api/dhl/calculate-po',
  '/api/dhl/collection-addresses', '/api/dhl/commission', '/api/dhl/config', '/api/dhl/documents/:id/:id',
  '/api/dhl/pickup', '/api/dhl/shipments', '/api/dhl/track/:id', '/api/partner/summary',
  '/api/public/footer-badges',
  /* §Stage 0.3u–0.3x (2026-12-06) — the footer-badge ADMIN path is now FULLY ported: its list,
     add, edit, reorder and remove all run on Supabase (the same badges function). */
  '/api/admin/footer-badges', '/api/admin/footer-badges/:id', '/api/admin/footer-badges/reorder',
  /* §Stage 0.3z (2026-12-06) — the campaign ADMIN path is now FULLY ported (create + edit). */
  '/api/admin/campaigns', '/api/admin/campaigns/:id',
  /* §Stage 0.4a (2026-12-06) — the CRM-note ADMIN path is now FULLY ported (add + tick). */
  '/api/admin/crm/:id/notes', '/api/admin/crm/notes/:id',
  /* §Stage 0.4b (2026-12-06) — the CASE admin path is now FULLY ported (reply + status). */
  '/api/admin/cases/:id/reply', '/api/admin/cases/:id/status',
  /* §Stage 0.4c (2026-12-06) — the message + onboarding-stage admin paths are now FULLY ported. */
  '/api/admin/messages', '/api/admin/onboarding/:id/stage',
  /* §Stage 0.4d (2026-12-06) — the PO-status admin path is now FULLY ported. */
  '/api/admin/po/:id/status',
  /* §Stage 0.4i (2026-12-06) — the social-post admin paths are now FULLY ported. */
  '/api/admin/marketing-studio/social', '/api/admin/marketing-studio/social/:id',
  /* §Stage 0.4k (2026-12-06) — the tenant fulfillment-track admin path is now FULLY ported. */
  '/api/admin/tenants/:id/track',
  /* §Stage 0.4l (2026-12-06) — the brand commercial-settings admin path is now FULLY ported. */
  '/api/admin/brands/:id/commercial-settings',
  /* §Stage 0.4m (2026-12-06) — the growth-request path is now FULLY ported. */
  '/api/admin/brands/:id/growth-request',
  /* §Stage 0.4p (2026-12-06) — the partner PO acknowledge + decision paths are now FULLY ported. */
  '/api/partner/po/:id/acknowledge',
  '/api/partner/po/:id/decision',
  /* §Stage 0.4q (2026-12-06) — the REST of the partner actions are now FULLY ported: open a case,
     reply to a case, post in the live chat, approve a campaign. */
  '/api/partner/cases',
  '/api/partner/cases/:id/reply',
  '/api/partner/messages',
  '/api/partner/campaigns/:id/approve',
  /* §Stage 0.4r (2026-12-06) — the SP-API governance ACTIONS are now FULLY ported (connection
     test, vault key rotation, 30-day PII purge, staff revoke, incident drill). `aplus-status` is
     DELIBERATELY NOT here: its live branch calls Amazon LWA, so it belongs with the credential
     activation (like the AI-keys test path, §0.4n). */
  '/api/admin/spapi/test-connection',
  '/api/admin/spapi/rotate-key',
  '/api/admin/spapi/purge-pii',
  '/api/admin/spapi/staff/:id/revoke',
  '/api/admin/spapi/incidents/drill',
  /* §Stage 0.4s (2026-12-06) — the AGENCY group is now FULLY ported (directory, onboarding,
     activation, team add/update, talent add, talent portal access). */
  '/api/agencies',
  '/api/agencies/onboard',
  '/api/agencies/:id/activate',
  '/api/agencies/:id/team',
  '/api/agencies/:id/team/:id',
  '/api/agencies/:id/talents',
  '/api/agencies/:id/talents/:id/access',
  /* §Stage 0.4t (2026-12-06) — the TALENT CONCEPT workflow is now FULLY ported (list, submit,
     review, resubmit). The stores + mockup.svg are the remaining talent paths (ported together,
     because a store's product images ARE mockup.svg URLs). */
  '/api/talent/concepts',
  '/api/talent/concepts/:id/review',
  '/api/talent/concepts/:id/resubmit',
  /* §Stage 0.4u (2026-12-06) — the talent STORES + the public MOCKUP are now FULLY ported. The store
     record's product images ARE `mockup.svg` URLs, so both went in one step; the client rewrites those
     URLs to the function as the store data arrives. */
  '/api/talent/stores',
  '/api/talent/stores/:id',
  '/api/talent/mockup.svg',
  /* §Stage 0.4v (2026-12-06) — the admin APPEARANCE write is now ported (the same
     `platform-appearance` function serves the public read and the admin update). */
  '/api/admin/appearance',
  /* §Stage 0.4w (2026-12-06) — the sign-out endpoint and the Printful CDN image proxy are now ported
     (the proxy is credential-free: it forwards to the PUBLIC CDN). `catalog-feed` is NOT here — it is
     provider-backed (a Printful catalog API) with NO provider configured anywhere, so it belongs with
     the credential activation; the client already falls back to a static snapshot. */
  '/api/auth/logout',
  '/api/cdn-img:id',
  /* §Stage 0.4x–0.4y (2026-12-06) — the Super-Admin AI-keys READ and CONFIG WRITE are now FULLY
     ported (the catalogue/masked state, and the non-secret config write). The TEST path
     `/api/super-admin/ai-keys/:id/test` is DELIBERATELY NOT here: it calls OpenRouter, so it belongs
     with the credential activation (the same rule as `aplus-status` and `catalog-feed`). */
  '/api/super-admin/ai-keys',
  '/api/super-admin/ai-keys/:id',
  /* §Integrations Phase 5 (2026-12-07) — the AI MODE write. The same `platform-super-admin-ai-keys`
     function serves it (`?action=set-mode`); the local server route is the dev fallback. */
  '/api/super-admin/ai-keys/mode',
  /* §Stage 0.4z (2026-12-10) — the FIRST FIVE OF THE LAST AI PATHS are now served by the
     `platform-ai-features` function (client wiring in `src/lib/ai/featureAi.ts`). The function makes
     NO OpenRouter call: `status` is a real read, and every generation op fails closed. Asserted by
     `scripts/validate-ai-features-port.mjs`. */
  '/api/ai/status',
  '/api/ai/proxy',
  '/api/campaigns/generate',
  '/api/research/brief',
  '/api/outreach/generate',
  /* §Stage 0.4z Batch 2 (2026-12-10) — the two DISCOVERY paths join `platform-ai-features`, and the
     two PRINTFUL catalogue paths are served MOCK-FIRST by `platform-catalog-feed`. Asserted by
     `scripts/validate-ai-features-port.mjs` and `scripts/validate-catalog-feed-port.mjs`. */
  '/api/discovery/scout',
  '/api/discovery/lookup',
  '/api/catalog-feed',
  '/api/catalog-feed/:id',
  /* §Stage 0.4z Batch 3 (2026-12-10) — the seven AMAZON paths, served MOCK-FIRST by
     `platform-amazon-provider`. The function holds NO Amazon host and performs NO `fetch(` at all, so
     an SP-API call is impossible from it. Asserted by `scripts/validate-amazon-provider-port.mjs`. */
  '/api/spapi/rdt-check',
  '/api/admin/spapi/aplus-status',
  '/api/amazon/vine/validate',
  '/api/amazon/vine/nominate',
  '/api/amazon/vine/:id/enroll',
  '/api/amazon/aplus',
  '/api/amazon/marketing-packages',
  /* §Stage 0.4z Batch 4 (2026-12-10) — THE LAST PATH: the AI KEY TEST, served by the EXISTING
     `platform-super-admin-ai-keys` function (`?action=test-key`). SIMULATION ONLY: that branch makes
     no provider request at all. Asserted by `scripts/validate-ai-no-provider-while-simulation.mjs`. */
  '/api/super-admin/ai-keys/:id/test',
]);

/**
 * THE DEFINITION (stated, so the number is reproducible): a client `/api/*` literal counts as
 * PORTED when either the literal itself is served by a Supabase function, or it is a
 * PARAMETER-SUFFIXED / SUB-PATH VARIANT of one that is — e.g. `/api/admin/overview?brandId=…`
 * folds into `/api/admin/overview`, and `/api/admin/marketing-studio/social` folds into
 * `/api/admin/marketing-studio` (the same function serves all three). Without folding, one
 * endpoint served by one function would be counted several times.
 *
 * IT IS PATH-LEVEL AND DELIBERATELY CONSERVATIVE: a path whose app calls still fall back to `/api`
 * for SOME methods counts as UNPORTED (e.g. the footer-badge path now READS, CREATES and REMOVES on
 * Supabase but its edit/reorder still do not). The remaining figure is therefore an UPPER BOUND and
 * never under-states the work.
 *
 * MAINTENANCE (so the figure cannot go stale): when a path becomes FULLY ported, add it to
 * PORTED_PATHS in the same change that finishes it. Until then this gate reports the higher number.
 */
const PORTED_PREFIXES = [
  '/api/admin/overview',
  '/api/admin/marketing-studio',
  '/api/admin/platform-config',
  '/api/admin/spapi/governance',
  '/api/partner/summary',
  '/api/dhl/documents/:id',
  '/api/dhl/track/:id',
  '/api/dhl/collection-addresses',
];

/**
 * §P8 (2026-12-11) — DISCOVERY, NOT A HAND LIST.
 *
 * WHY. `isPorted` was a HAND-WRITTEN set plus a short prefix list. Adding the P8
 * shipping-ledger client call (`/api/admin/shipping-ledger`, routed to
 * `platform-shipping-ledger`) made this gate FAIL with "RECORDED 0 but MEASURED 1" —
 * because nobody had remembered to add a line to the list. That is the SAME defect
 * class `validate-all.mjs` removed from the gate list itself (rule 09 §4: the standard
 * command must DISCOVER its gates), and the same class rule 03 forbids: a second,
 * hand-maintained representation of a fact that the code already states.
 *
 * WHAT REPLACES IT. The client's ONE established porting pattern is:
 *
 *     const functions = supabaseFunctionsBase();
 *     return functions ? apiRequest(`${functions}/platform-…`) : apiRequest('/api/…');
 *
 * so the gate now READS that structure: a path counts as PORTED when its literal
 * appears in the client within a short window of a `platform-…` function name. A new
 * port is therefore discovered the moment it is written — no list to forget. The
 * explicit sets above are KEPT as an additional source (some paths are routed in other
 * files, e.g. `src/lib/ai/featureAi.ts`), so nothing that was ported stops counting.
 */
const ROUTE_WINDOW = 400;
function isRoutedToAFunction(path) {
  /* `:id` is the gate's normalisation of a `${…}` interpolation, so match it as one. */
  const pattern = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/:id/g, '[^"\'`]*');
  /*
   * THE TERNARY, ENCODED. The project's porting pattern is:
   *     return functions
   *       ? apiRequest(`${functions}/platform-…`)
   *       : apiRequest('/api/…');
   * so the check requires the `platform-…` name to come FIRST and the `/api/…` literal to
   * come AFTER it inside the SAME fallback call. A plain "is a platform- name nearby"
   * window was the first attempt and it PASSED FOR THE WRONG REASON — proved by mutation,
   * where the path picked up the NEXT function's `platform-` name. The bounds are tight
   * and directional, so a neighbouring function can no longer satisfy the check.
   */
  const ternary = new RegExp(
    'platform-[a-z0-9-]+[\\s\\S]{0,200}?:[\\s\\S]{0,120}?apiRequest\\(\\s*["\'`]' + pattern + '["\'`]'
  );
  return ternary.test(client);
}
const isPorted = (p) =>
  PORTED_PATHS.has(p) || PORTED_PREFIXES.some((pre) => p.startsWith(pre)) || isRoutedToAFunction(p);

const unported = [...paths].filter((p) => !isPorted(p)).sort();

console.log(`API-PORT INVENTORY (measured — never retyped)\n`);
console.log(`  client /api/* paths      : ${paths.size}`);
console.log(`  served by a platform-… fn: ${paths.size - unported.length}`);
console.log(`  platform-… functions live: ${deployed.length} (routed in the client: ${routed.size})`);
console.log(`  UNPORTED                 : ${unported.length}\n`);

/* ── 3. the recorded figure must MATCH the measurement ─────────────────────────────────── */
/* §Stage 0.4z (2026-12-10) — REPOINTED, NOT WEAKENED. This block used to match the FIRST
   `N are UNPORTED` anywhere in the file. That text lives inside the resume block's HISTORICAL
   records ("kept for the record"), so the gate was comparing the measurement against an OLD
   session's figure and would have forced a historical record to be rewritten — i.e. it would have
   demanded the falsification of history. It now reads an EXPLICIT current marker, and FAILS LOUDLY
   when that marker is absent (a check that cannot find its source is a failure, not a pass). */
const status = readFileSync('PROJECT_STATUS.md', 'utf8');
const m = status.match(/CURRENT UNPORTED:\s*(\d+)/);
let fail = 0;
if (!m) {
  fail += 1;
  console.log(`  ✗ PROJECT_STATUS.md records no "CURRENT UNPORTED: <n>" figure — the current scope must be stated explicitly`);
} else if (Number(m[1]) !== unported.length) {
  fail += 1;
  console.log(`  ✗ RECORDED ${m[1]} but MEASURED ${unported.length} — re-measure and correct PROJECT_STATUS.md`);
} else {
  console.log(`  ✓ the recorded current unported count (${m[1]}) matches the measurement (${unported.length})`);
}

console.log('');
for (const p of unported) console.log('   ', p);
console.log(`\nAPI_PORT_INVENTORY: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
