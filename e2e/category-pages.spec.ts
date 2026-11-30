/**
 * §PHASE 11 — THE TEN DEDICATED CATEGORY PAGES — §RETIRED INTO AN ABSENCE GUARD
 * (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That each of the ten category pages rendered its own
 * `<h1>`, its own description, its three questions and its deeper content, with a
 * picture that decodes and no horizontal overflow — and that the footer linked each
 * category to its own page.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the ten pages and the
 * category owner that fed them are gone. This spec is REWRITTEN into an absence guard
 * (rule 08), not deleted: it proves the pages are gone and that a category address
 * lands on the sign-in screen rather than rendering a marketing page.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§PHASE A3-2b — the ten category pages are GONE', () => {
  test('the category owner and the category renderer are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/config/categoryGuides.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/CategoryPage.tsx'))).toBe(false);
  });

  test('a category address lands on the sign-in screen, not a marketing page', async ({ page }) => {
    await page.goto('/categories/home', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    /* The removed page's own markers must not be on the screen. */
    await expect(page.locator('figure img')).toHaveCount(0);
    await expect(page.locator('[data-category-page-link]')).toHaveCount(0);
  });

  test('no footer category links remain on the entry screen', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('footer a[href^="/categories/"]')).toHaveCount(0);
  });
});
