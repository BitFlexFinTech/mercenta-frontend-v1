/**
 * §W-4 LIVE VERIFICATION — real-browser walkthrough of the deployed demo.
 *
 * Runs against `https://demo.mercenta.co.uk` (the deployed W-4 build), NOT the
 * local dev server. It drives the LIVE site like a tester:
 *   1. logs in as Mercenta Admin Hub via the one-click demo card,
 *   2. opens the Logistics Hub,
 *   3. asserts the WePrep rate card section renders the real devan-20ft figure
 *      (£375.00) with the SLA citation and the admin maintenance control,
 *   4. asserts a brand sees the same card read-only.
 *
 * This is the §10 completion-contract live leg: the changed functionality is
 * verified ON the live site, and the site's index/asset byte-identity to the
 * verified W-4 commit is asserted separately in the deploy check.
 *
 * Run only against the live site: `npx playwright test e2e/weprep-live-verify.spec.ts`.
 * It is NOT part of the normal local suite (the local suite uses the dev server).
 */
import { test, expect } from '@playwright/test';

const LIVE = 'https://demo.mercenta.co.uk';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  // Same entry the canonical helper and verify-live-demo.mjs use on the live
  // site: the legacy-shell sign-in screen, then the exact demo-card label.
  await page.goto(`${LIVE}/?console=legacy`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('heading', { name: 'Partner Login' }).waitFor({ state: 'visible', timeout: 25000 });
  await page.click('text=Mercenta Admin Hub');
  await page.waitForTimeout(2000);
}

async function loginAsBrand(page: import('@playwright/test').Page) {
  await page.goto(`${LIVE}/?console=legacy`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('heading', { name: 'Partner Login' }).waitFor({ state: 'visible', timeout: 25000 });
  await page.click('text=Tapatío');
  await page.waitForTimeout(2000);
}

async function openLogisticsNav(page: import('@playwright/test').Page) {
  await page.locator('nav').getByRole('button', { name: 'Logistics Hub' }).first().click();
  await page.waitForTimeout(2000);
}

test.describe('§W-4 live demo (demo.mercenta.co.uk)', () => {
  test('1. admin: Logistics Hub shows the WePrep rate card with the real figure, citation and maintenance control', async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await openLogisticsNav(page);

    const card = page.getByTestId('weprep-rate-card-admin');
    await expect(card).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(/Source: Service Level Agreement/).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('£375.00').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('weprep-rate-admin-maintenance')).toBeVisible({ timeout: 15000 });
  });

  test('2. brand: Logistics Hub shows the same card read-only, no maintenance control', async ({ page }) => {
    await loginAsBrand(page);
    await openLogisticsNav(page);

    const card = page.getByTestId('weprep-rate-card-brand');
    await expect(card).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('£375.00').first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('weprep-rate-admin-maintenance')).toHaveCount(0);
  });
});