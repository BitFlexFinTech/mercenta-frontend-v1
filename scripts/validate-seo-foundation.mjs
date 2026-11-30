#!/usr/bin/env node
/**
 * §SEO FOUNDATION — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 * WHAT IT USED TO ASSERT. That the PUBLIC marketing site had a technical discoverability
 * foundation: a route SSOT (`src/lib/seo/publicRoutes.ts`) with 27 routes and their metadata,
 * a robots.txt that advertised every one of them, a sitemap that listed them, an index.html
 * whose static metadata mirrored the SSOT home description, and a pure metadata builder that
 * gave each public route its OWN canonical.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store (the public
 * site is a separate store, `BitFlexFinTech/Mercenta`, served at mercenta.co.uk). So the
 * public-route layer this gate read is GONE, and the assertions below are INVERTED.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   S0  NON-VACUITY. The surviving owners this gate reads are real and non-trivial; a check
 *       that finds nothing is a FAILURE, not a pass (rule 10 §5).
 *   S1  THE ABSENCE GUARD PROPER: the public route registry and the marketing tree are gone.
 *   S2  THE SURVIVING METADATA BUILDER IS FAIL-CLOSED. `buildRouteMetadata` now resolves EVERY
 *       address this store serves to `noindex, nofollow` with NO canonical — exercised against
 *       the real module for all three environments (`login`, `brand`, `admin`).
 *   S3  THE STATIC FILES ARE HONEST. robots.txt disallows everything and advertises nothing;
 *       the sitemap lists nothing; index.html carries no canonical, a `noindex` directive and
 *       ONE structured-data node (the Organization) that is true of this store.
 *   S4  THE ONE WRITER IS MOUNTED. `App.tsx` mounts `RouteMetadata`, the single metadata writer.
 *   S5  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 *
 * Run: node scripts/validate-seo-foundation.mjs
 */
import { createServer } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = process.cwd();
const read = (p) => readFileSync(resolve(ROOT, p), 'utf8');

let failures = 0;
let checks = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

let networkCalls = 0;
globalThis.fetch = async (input) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(input)}`);
};

const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error' });
try {
  const meta = await server.ssrLoadModule('/src/lib/seo/routeMetadata.ts');
  const brand = await server.ssrLoadModule('/src/config/brand.ts');

  /* ── S0. Non-vacuity ─────────────────────────────────────────────────────── */
  test(
    'S0a the surviving metadata builder is real and non-trivial (a check that finds nothing is a failure)',
    typeof meta.buildRouteMetadata === 'function' && typeof meta.applyRouteMetadata === 'function'
  );
  test(
    'S0b the brand owner survives and names the company',
    typeof brand.BRAND_NAME === 'string' && brand.BRAND_NAME.length > 2
  );

  /* ── S1. The absence guard proper ────────────────────────────────────────── */
  test(
    'S1a the public route registry is GONE (this store has no public routes)',
    !existsSync(resolve(ROOT, 'src/lib/seo/publicRoutes.ts'))
  );
  test('S1b the whole marketing tree is GONE', !existsSync(resolve(ROOT, 'src/components/marketing')));
  test('S1c the public page content owner is GONE', !existsSync(resolve(ROOT, 'src/config/publicPages.ts')));
  test('S1d the category-guide owner is GONE', !existsSync(resolve(ROOT, 'src/config/categoryGuides.ts')));

  /* ── S2. The surviving builder is fail-closed for EVERY environment ──────── */
  const login = meta.buildRouteMetadata({ pathname: '/', environment: 'login' });
  const brandHome = meta.buildRouteMetadata({ pathname: '/brand/orders', environment: 'brand' });
  const adminHome = meta.buildRouteMetadata({ pathname: '/admin/console', environment: 'admin' });
  const unknown = meta.buildRouteMetadata({ pathname: '/not-a-real-page', environment: 'login' });

  test('S2a the sign-in address is noindex, nofollow', login.robots === 'noindex, nofollow', login.robots);
  test('S2b a brand-portal address is noindex, nofollow', brandHome.robots === 'noindex, nofollow', brandHome.robots);
  test('S2c an admin address is noindex, nofollow', adminHome.robots === 'noindex, nofollow', adminHome.robots);
  test('S2d an unknown address is noindex, nofollow', unknown.robots === 'noindex, nofollow', unknown.robots);
  test(
    'S2e NO address this store serves carries a canonical',
    [login, brandHome, adminHome, unknown].every((m) => m.canonicalUrl === null)
  );
  test(
    'S2f a brand/admin address is classified PRIVATE (authenticated)',
    brandHome.kind === 'private' && adminHome.kind === 'private',
    `${brandHome.kind} / ${adminHome.kind}`
  );
  test(
    'S2g the fail-closed decision is DETERMINISTIC',
    JSON.stringify(meta.buildRouteMetadata({ pathname: '/', environment: 'login' })) === JSON.stringify(login)
  );
  test(
    'S2h the path normalisation the runtime uses still works',
    meta.normalizePath('/a//b/?x=1') === '/a/b' && meta.normalizePath('/') === '/'
  );

  /* ── S3. The static files are honest ────────────────────────────────────── */
  const robots = read('public/robots.txt');
  test('S3a robots.txt disallows EVERYTHING', /^\s*Disallow:\s*\/\s*$/m.test(robots));
  test('S3b robots.txt advertises NO public page (no Allow directive)', !/^\s*Allow:/m.test(robots));
  test('S3c robots.txt points at NO sitemap (there is no public page to list)', !/^\s*Sitemap:/m.test(robots));

  const sitemap = read('public/sitemap.xml');
  test('S3d the sitemap lists NO public page', !/<loc>/.test(sitemap));

  const indexHtml = read('index.html');
  test('S3e index.html carries NO canonical link', !/rel=["']canonical["']/i.test(indexHtml));
  test(
    'S3f index.html declares noindex, nofollow',
    /name=["']robots["']\s+content=["']noindex, nofollow["']/i.test(indexHtml)
  );
  test(
    'S3g index.html carries exactly ONE structured-data node',
    (indexHtml.match(/application\/ld\+json/g) ?? []).length === 1
  );
  test(
    'S3h the one structured-data node is the Organization (true of this store)',
    /"@type":\s*"Organization"/.test(indexHtml) &&
      !/"@type":\s*"WebSite"/.test(indexHtml) &&
      !/"@type":\s*"WebPage"/.test(indexHtml)
  );
  test(
    'S3i the noscript block is a NOTICE, not a second copy of the site',
    /<noscript>/.test(indexHtml) && !/<noscript>[\s\S]*?<h2/i.test(indexHtml)
  );

  /* ── S4. The one writer is mounted ──────────────────────────────────────── */
  const appSource = read('src/App.tsx');
  test('S4a App.tsx mounts the ONE metadata writer', /<RouteMetadata\s*\/>/.test(appSource));

  /* ── S5. Zero network ───────────────────────────────────────────────────── */
  test('S5 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

  console.log(
    failures === 0
      ? `\nSEO_FOUNDATION_VALIDATION_PASS (${checks} checks)`
      : `\nSEO_FOUNDATION_VALIDATION_FAIL (${failures} of ${checks})`
  );
} finally {
  await server.close();
}
if (failures > 0) process.exit(1);
