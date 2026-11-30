/**
 * §PUBLIC MESSAGING B4 — THE PUBLIC CHROME — §RETIRED INTO AN ABSENCE GUARD
 * (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That the public site's footer carried its ten category
 * columns (read from `APPROVED_CATEGORIES`), the cookie notice STUCK across a reload and
 * could be re-opened, and the header and footer never named the same destination two
 * ways.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the public chrome
 * (`PublicNav`, `PublicFooter`, `CookieNotice`), the navigation owner and the category
 * owner are gone. This spec is REWRITTEN into an absence guard (rule 08), not deleted:
 * it proves the public chrome is absent and that the sign-in screen this store DOES
 * serve carries no public footer or cookie notice.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPROVED_CATEGORIES } from '../src/types';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§PHASE A3-2b — the public chrome is GONE; the category owner survives', () => {
  test('the public navigation, footer and cookie notice are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/components/marketing/PublicNav.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/PublicFooter.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/CookieNotice.tsx'))).toBe(false);
  });

  test('the APPROVED category owner survives (it is a platform fact, not marketing)', () => {
    expect(Array.isArray(APPROVED_CATEGORIES)).toBe(true);
    expect(APPROVED_CATEGORIES.length).toBeGreaterThan(0);
  });

  test('the sign-in screen carries no public footer and no cookie notice', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });

    /* The removed chrome's own markers must not be on the screen. */
    await expect(page.locator('footer')).toHaveCount(0);
    await expect(page.locator('[role="region"][aria-label*="cookie" i]')).toHaveCount(0);
    await expect(page.locator('nav[aria-label="Primary"]')).toHaveCount(0);
  });
});
