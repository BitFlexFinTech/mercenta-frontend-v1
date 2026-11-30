/**
 * §BATCH 4b — THE HOMEPAGE'S FIXED-DARK SURFACES — §RETIRED INTO AN ABSENCE GUARD
 * (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. The front page was a FIXED-DARK design, and two
 * real defects shipped on it: the flow diagram's final step rendered white-on-
 * white, and the alpha-shim layer had mapped `bg-ink/80` scrims onto the
 * appearance-reactive surface token. This spec drove the real page in BOTH
 * appearances and measured the pixels: every fixed-dark surface stays dark, and
 * its text clears its floor.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the homepage and its
 * fixed-dark surfaces are GONE. This spec is REWRITTEN into an absence guard
 * (rule 08), not deleted: it proves the surfaces are absent and the sign-in
 * screen is the entry.
 */
import { test, expect } from '@playwright/test';

const SURFACES = ['#infrastructure', '#how-it-works', '#why-mercenta'];

test.describe('§PHASE A3-2b — the homepage fixed-dark surfaces are GONE from this store', () => {
  for (const theme of ['brand-dark', 'brand-light'] as const) {
    test(`the homepage surfaces do not render on '${theme}' — the sign-in screen is the entry`, async ({
      page,
    }) => {
      await page.goto('/');
      await page.evaluate((id) => window.localStorage.setItem('mercenta.theme', id), theme);
      await page.reload();
      await page.waitForTimeout(700);

      /* The sign-in entry is what renders, never the removed homepage. */
      await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
      for (const sel of SURFACES) {
        await expect(page.locator(sel)).toHaveCount(0);
      }
      /* The removed surface's own markers must not be on the screen. */
      await expect(page.locator('[data-testid="home-hero"]')).toHaveCount(0);
    });
  }
});
