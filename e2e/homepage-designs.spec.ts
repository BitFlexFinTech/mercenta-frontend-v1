/**
 * §BRAND REDESIGN — THE HOMEPAGE DESIGNS — §RETIRED INTO AN ABSENCE GUARD
 * (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That designs B (Grid), C (Signal), D (Mark) and
 * E (Concept 3) could be selected in the Super Admin Homepage Editor, published,
 * and rendered on the PUBLIC homepage — in both approved appearances, with a
 * screenshot per design per appearance.
 *
 * §PHASE A3-2b removed the shop-front from this store: the Homepage Editor
 * (`HomepageEditor.tsx`), its content model (`homepageContent.ts`,
 * `homepageDesign.ts`) and the public `Home` surface are all gone. This spec is
 * REWRITTEN into an absence guard (rule 08), not deleted: it proves the editor,
 * the design picker and the public homepage are absent, and that the Super Admin
 * panel still opens and works.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loginAs } from './helpers/auth';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§PHASE A3-2b — the homepage designs are GONE; the Super Admin panel still works', () => {
  test('the editor, its design definitions and the public Home are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/components/admin/HomepageEditor.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/config/homepageDesign.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/config/homepageContent.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/Home.tsx'))).toBe(false);
  });

  test('no homepage design marker or picker renders anywhere, and the sign-in screen is the entry', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    /* The removed surface's own markers must not be on the screen. */
    await expect(page.locator('[data-testid="home-hero"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="homepage-design-picker"]')).toHaveCount(0);
  });

  test('the Super Admin panel still opens and offers no Homepage Editor', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 900);
    await page.click('nav[aria-label="Primary"] >> text=Super Admin');
    await page.waitForTimeout(700);
    await expect(page.locator('text=Homepage Editor')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: /Super Admin/i }).first()).toBeVisible({ timeout: 6000 });
  });
});
