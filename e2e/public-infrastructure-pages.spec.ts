/**
 * §PUBLIC SURFACES BATCH 5 PART 2 — THE ENRICHED PUBLIC PAGES — §RETIRED INTO AN
 * ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That each enriched public page rendered its opening,
 * a labelled worked illustration, a "what it does not do" panel, exactly one next step,
 * and pictures that decode at BOTH widths — the browser half of
 * `scripts/validate-public-page-standard.mjs`.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the content model
 * (`publicPages.ts`), the renderer (`PublicContentPage.tsx`) and the whole
 * `src/components/marketing/` tree are gone. This spec is REWRITTEN into an absence
 * guard (rule 08), not deleted: it proves the pages are gone and that a former page
 * address lands on the sign-in screen.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A representative address from each removed public group. */
const REMOVED_ADDRESSES = [
  '/infrastructure/vendor-of-record',
  '/platform',
  '/solutions/institutional-partners',
  '/company/why-mercenta',
  '/commercial/pricing',
  '/resources/uk-retail-guide',
];

test.describe('§PHASE A3-2b — the enriched public pages are GONE', () => {
  test('the public content model and renderer are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/config/publicPages.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/PublicContentPage.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing'))).toBe(false);
  });

  for (const address of REMOVED_ADDRESSES) {
    test(`${address} lands on the sign-in screen, not a marketing page`, async ({ page }) => {
      await page.goto(address, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
      /* The removed page's own markers must not be on the screen. */
      await expect(page.locator('[data-testid="public-content-cta"]')).toHaveCount(0);
      await expect(page.locator('main img')).toHaveCount(0);
    });
  }
});
