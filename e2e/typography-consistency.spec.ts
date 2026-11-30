/**
 * §PHASE 12 (2026-11-29, owner report: "why is the font different in some places? this is unacceptable")
 *
 * WHY THIS FILE EXISTS. The owner could SEE that the typeface changed between pages. The cause was measurable
 * but invisible in a source review: `src/index.css` set the document default to a ported leftover (Geist),
 * and the live homepage additionally rooted its own subtree at `font-geist`, so the homepage was Geist while
 * every other public page was Plus Jakarta Sans — including the same footer, which therefore rendered in two
 * different typefaces depending on which page you were on.
 *
 * WHAT IT ASSERTS, ACROSS FOUR PAGES:
 *   1. one interface family — the computed font of body text and of the biggest heading is IDENTICAL on every
 *      page (read from the browser, never retyped);
 *   2. one mono face — label type is identical on every page (the project uses mono for eyebrows/labels, and
 *      it is part of the look, so it must not drift either);
 *   3. only the declared faces are DOWNLOADED — no page fetches a font whose family nothing uses. The old
 *      document pulled eight faces; five were dead weight.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

/**
 * §PHASE A3-2b — REPOINTED (rule 08). The four surfaces this spec used to walk were
 * the shop-front's public pages (`/`, `/categories`, `/categories/home`,
 * `/how-it-works`) — all REMOVED from this store. The "one site, one typeface"
 * contract still binds: the surfaces that must look like one site are now the
 * sign-in entry and the product surfaces a signed-in operator uses. The entry
 * renders no mono labels (there is nothing to label on the front door), so the
 * mono-face assertion walks the product surfaces that DO render labels, and the
 * entry is pinned ABSENT of mono — a label font drifting back onto the front door
 * is exactly the class of defect this spec exists for.
 */

/** Walk the surviving product surfaces (legacy shell), returning their font facts. */
async function walkSurfaces(page: import('@playwright/test').Page) {
  await loginAs(page, 'Super Admin — Tadii', 1400);
  await page.getByTestId('dashboard-loaded').waitFor({ timeout: 12000 });
  const out: Record<string, unknown>[] = [];
  const paths = ['/admin/overview', '/admin/logistics', '/admin/integrations'];
  for (const path of paths) {
    await page.goto(`${path}?console=legacy`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const family = (el: Element | null) => (el ? getComputedStyle(el).fontFamily : 'MISSING');
      const h1 = document.querySelector('h1');
      const mono = document.querySelector('[class*="font-mono"]');
      /* BODY TEXT means prose, not a label: the first paragraph in <main> that is NOT set in the mono face. */
      const p = document.querySelector('main p:not([class*="font-mono"])');
      return { heading: family(h1), mono: family(mono), bodyText: family(p) };
    });
    out.push({ path, ...r });
  }
  return out;
}

test.describe('Typography — one site, one typeface', () => {
  test('every product surface sets the same interface family', async ({ page }) => {
    const seen = await walkSurfaces(page);

    const headingFamilies = [...new Set(seen.map((s) => String(s.heading)))];
    const bodyFamilies = [...new Set(seen.map((s) => String(s.bodyText)))];

    expect(headingFamilies, `headings differ across surfaces: ${JSON.stringify(seen)}`).toHaveLength(1);
    expect(bodyFamilies, `body text differs across surfaces: ${JSON.stringify(seen)}`).toHaveLength(1);
    /* The one family must be the declared one, not merely "the same wrong family everywhere". */
    expect(String(seen[0].heading)).toContain('Plus Jakarta Sans');
  });

  test('every product surface sets the same mono face for labels, and the sign-in entry renders none', async ({ page }) => {
    const seen = await walkSurfaces(page);
    const monoFamilies = [...new Set(seen.map((s) => String(s.mono)))];
    expect(monoFamilies, `mono faces differ across surfaces: ${JSON.stringify(seen)}`).toHaveLength(1);
    expect(monoFamilies[0]).toContain('Geist Mono');

    /* §PHASE A3-2b — the sign-in entry must not root a label font of its own. */
    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(400);
    const entryMono = await page.evaluate(() => !!document.querySelector('[class*="font-mono"]'));
    expect(entryMono, 'the sign-in entry must render no mono label element').toBe(false);
  });

  test('only the faces the site actually uses are downloaded', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    /* §PHASE 12 — the font stylesheet is requested with `media="print" onload="this.media='all'"`, i.e. AFTER
       first paint. Reading the resource list at DOMContentLoaded returned an empty list and the assertion
       failed on its own timing, not on the product. Wait for the request to actually be recorded. */
    await page.waitForTimeout(1200);
    const requested = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((url) => url.includes('fonts.googleapis.com'))
    );
    const requestedFamilies = requested.join(' ');
    expect(requestedFamilies).toContain('Plus+Jakarta+Sans');
    expect(requestedFamilies).toContain('Geist+Mono');
    /* The ported leftovers: nothing in src/ uses them any more, so requesting them is pure weight. */
    for (const dead of ['Archivo', 'Bricolage', 'Schibsted', 'Source+Serif', 'family=Geist:', 'IBM+Plex+Mono']) {
      expect(requestedFamilies, `a font nothing uses is still downloaded: ${dead}`).not.toContain(dead);
    }
  });
});