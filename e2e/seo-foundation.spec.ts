/**
 * §SEO FOUNDATION — browser verification of the route-metadata layer.
 *
 * Proves in a real Chromium that the ADDRESS, the document metadata and the
 * rendered view agree — the class of defect a typecheck/build cannot see:
 *
 *   1. a direct URL (/faq) renders the FAQ page with its OWN title, description,
 *      canonical and `index, follow` (before this, every route advertised the
 *      homepage title and canonicalised to `/`);
 *   2. an in-app navigation pushes the URL and re-applies the metadata;
 *   3. an UNKNOWN path is `noindex, nofollow` with NO canonical element;
 *   4. a PRIVATE path (/admin) is `noindex, nofollow` with NO canonical;
 *   5. an AUTHENTICATED session is private even at `/`;
 *   6. the public pages still render (no functional regression from the change).
 *
 * Dev server started by playwright.config.ts (npm run dev, :5184).
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

async function metaContent(page: import('@playwright/test').Page, name: string) {
  return page.locator(`meta[name="${name}"]`).first().getAttribute('content');
}

test.describe('§SEO FOUNDATION — route metadata', () => {
  test('1. no public route is served — a former public path lands on the sign-in entry, noindex, no canonical', async ({ page }) => {
    /* §PHASE A3-2b — the shop-front left this store, so there is no `/faq`, no public
       content route at all. The metadata layer rebuilt with NO public-route concept:
       every non-product path fails closed to the sign-in entry, and the entry is
       `noindex, nofollow` with NO canonical (nothing here may be indexed). */
    await page.goto('/faq');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 12000 });
    expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    // The sign-in entry carries NO canonical at all (nothing to index, nothing to
    // canonicalise to — the old homepage canonical must not be advertised).
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('2. in-app navigation pushes the URL and re-applies the private metadata', async ({ page }) => {
    /* §PHASE A3-2b — REPOINTED (rule 08): the old test navigated from the homepage to
       a public content page. There is no public content page any more; the in-app
       navigation contract is now asserted on a PRODUCT view, which is what a signed-in
       operator actually navigates between — the URL is pushed and the PRIVATE metadata
       (noindex, no canonical) is re-applied. */
    await loginAs(page, 'Super Admin — Tadii', 1400);
    await page.getByTestId('dashboard-loaded').waitFor({ timeout: 12000 });
    const nav = page.locator('nav[aria-label="Primary"]');
    await nav.getByRole('button', { name: 'Logistics Hub', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Logistics Hub' })).toBeVisible({ timeout: 12000 });
    expect(new URL(page.url()).pathname).toBe('/admin/logistics');
    expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('3. an UNKNOWN path is noindex with NO canonical', async ({ page }) => {
    await page.goto('/definitely-not-a-declared-page');
    await page.waitForTimeout(800);

    expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('4. a PRIVATE path is noindex with NO canonical', async ({ page }) => {
    await page.goto('/admin');
    await page.waitForTimeout(800);

    expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('5. an AUTHENTICATED session is private even at the root URL', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 1400);
    await page.getByTestId('dashboard-loaded').waitFor({ timeout: 12000 });

    expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  });

  test('6. every former public route now fails closed to the sign-in entry (no public surface)', async ({ page }) => {
    /* §PHASE A3-2b — the shop-front left this store, so the public routes this test
       used to walk (`/how-it-works`, `/uk-market-access`, `/for-brands`, `/faq`,
       `/privacy`, `/terms`, …) are GONE. The absence guard: every former address
       lands on the sign-in entry with PRIVATE metadata — never a marketing page,
       never indexable. */
    for (const path of ['/', '/how-it-works', '/uk-market-access', '/for-brands', '/faq', '/privacy', '/terms']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 12000 });
      expect(new URL(page.url()).pathname).toBe('/login');
      expect(await metaContent(page, 'robots')).toBe('noindex, nofollow');
    }
  });
});