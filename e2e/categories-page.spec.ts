/**
 * §PUBLIC SURFACES BATCH 5 — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That `/categories` rendered one card per APPROVED
 * category, each carrying its own explanation and caption, with every picture
 * decoding (a reserved box is not a picture) — the browser half of the static
 * `validate-category-guides.mjs` gate.
 *
 * §PHASE A3-2b removed the shop-front from this store, so `/categories` is not a
 * page here any more. This spec is REWRITTEN into an absence guard (rule 08), not
 * deleted: it now proves the page is GONE and that the category OWNER that fed it
 * still lives in the platform, because `APPROVED_CATEGORIES` is a platform fact
 * (which categories the business may trade in), not a marketing one.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPROVED_CATEGORIES } from '../src/types';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§PHASE A3-2b — the categories page is GONE; the category owner survives', () => {
  test('the category-guide owner and its page are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/config/categoryGuides.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/CategoryPage.tsx'))).toBe(false);
  });

  test('the APPROVED category owner still exists and is non-empty', () => {
    expect(Array.isArray(APPROVED_CATEGORIES)).toBe(true);
    expect(APPROVED_CATEGORIES.length).toBeGreaterThan(0);
  });

  test('/categories no longer renders a marketing page — it lands on the sign-in screen', async ({ page }) => {
    await page.goto('/categories');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    /* The removed page's own marker must not be present anywhere on the screen. */
    await expect(page.locator('[data-testid^="category-guide-"]')).toHaveCount(0);
  });
});