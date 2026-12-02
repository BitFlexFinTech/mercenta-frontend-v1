/**
 * §W-4 — WEPREP PRICING STRUCTURE — BROWSER VERIFICATION.
 *
 * The `validate-w4-weprep-pricing.mjs` validator proves the DOMAIN (rate card
 * SSOT, rate-at-date, overrides, POA discipline). This spec proves the SAME
 * behaviour is actually PRESENT in the running product:
 *   1  the admin Logistics Hub renders the WePrep rate card with the source
 *      citation, a REAL figure from the supplied SLA, a POA line shown as POA
 *      (never a number), and the effective-dated maintenance control;
 *   2  recording an override through the control is reflected with the
 *      "admin from <date>" marker (the panel reads the canonical store);
 *   3  the brand Logistics Hub renders the SAME card read-only — real figures,
 *      POA shown as POA, and NO maintenance control;
 *   4  the "waiting for the rate card" phrase is GONE (the card was supplied) —
 *      an absence guard in the product itself.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

async function openAdminLogistics(page: any) {
  await loginAs(page, 'Mercenta Admin Hub', 1100);
  await page.click('nav[aria-label="Primary"] >> text=Logistics Hub');
  await page.waitForTimeout(1300);
}

async function openBrandLogistics(page: any) {
  await loginAs(page, 'Tapatío', 1100);
  await page.click('nav[aria-label="Primary"] >> text=Logistics Hub');
  await page.waitForTimeout(1300);
}

test.describe('§W-4 — WePrep pricing structure', () => {
  test('1. admin Logistics Hub renders the WePrep rate card with a real figure and the source citation', async ({
    page,
  }) => {
    await openAdminLogistics(page);
    const card = page.getByTestId('weprep-rate-card-admin');
    await expect(card).toBeVisible({ timeout: 8000 });
    // Source citation — every figure traces to the supplied SLA.
    await expect(page.getByText(/Source: Service Level Agreement/).first()).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/Mercenta Partners 2026 3PL Rate Card/).first()).toBeVisible();
    // A REAL figure from the card (Devan 20ft £375.00 — the SLA's price).
    await expect(page.getByText('£375.00').first()).toBeVisible({ timeout: 5000 });
    // The minimum-spend note is rendered with the card.
    await expect(page.getByText(/minimum spend of £1,000 per calendar month/).first()).toBeVisible();
    // The maintenance control is present in admin scope.
    await expect(page.getByTestId('weprep-rate-admin-maintenance')).toBeVisible({ timeout: 5000 });
  });

  test('2. a POA line is shown as POA, never as a number', async ({ page }) => {
    await openAdminLogistics(page);
    const card = page.getByTestId('weprep-rate-card-admin');
    await expect(card).toBeVisible({ timeout: 8000 });
    // Item disposal is a price-on-application line: it must render "POA",
    // and no £ figure may pretend to be its confirmed price.
    const itemDisposalRow = card
      .locator('li', { hasText: 'Item disposal' })
      .first();
    await expect(itemDisposalRow).toBeVisible({ timeout: 5000 });
    await expect(itemDisposalRow.getByText('POA')).toBeVisible();
    await expect(itemDisposalRow.getByText(/£\d/)).toHaveCount(0);
  });

  test('3. recording an override reflects immediately (admin marker)', async ({ page }) => {
    await openAdminLogistics(page);
    const card = page.getByTestId('weprep-rate-card-admin');
    await expect(card).toBeVisible({ timeout: 8000 });
    // Open the maintenance control and record a devan-20ft override.
    await page.getByTestId('weprep-rate-admin-maintenance').scrollIntoViewIfNeeded();
    await page.locator('#weprep-rate-line').selectOption({ label: 'Devan 20ft' });
    await page.getByTestId('weprep-rate-price').fill('400');
    await page.getByTestId('weprep-rate-effective').fill('2026-07-01');
    await page.getByTestId('weprep-rate-reason').fill('Test override — annual review');
    await page.getByRole('button', { name: /Record override/ }).click();
    await expect(page.getByText(/Recorded — Devan 20ft from 2026-07-01/).first()).toBeVisible({ timeout: 5000 });
    // The devan-20ft row now carries the admin-effective marker.
    const devanRow = card.locator('li', { hasText: 'Devan 20ft' }).first();
    await expect(devanRow.getByText(/admin from 2026-07-01/)).toBeVisible({ timeout: 5000 });
  });

  test('4. brand Logistics Hub shows the SAME card read-only — real figure, no maintenance control', async ({
    page,
  }) => {
    await openBrandLogistics(page);
    const card = page.getByTestId('weprep-rate-card-brand');
    await expect(card).toBeVisible({ timeout: 8000 });
    await expect(page.getByText('£375.00').first()).toBeVisible({ timeout: 5000 });
    // Read-only: no maintenance control in brand scope.
    await expect(page.getByTestId('weprep-rate-admin-maintenance')).toHaveCount(0);
    // No "Record override" anywhere on the brand card.
    await expect(card.getByRole('button', { name: /Record override/ })).toHaveCount(0);
  });

  test('5. ABSENCE GUARD — the "waiting for the rate card" state is GONE', async ({ page }) => {
    await openBrandLogistics(page);
    const card = page.getByTestId('weprep-rate-card-brand');
    await expect(card).toBeVisible({ timeout: 8000 });
    await expect(card.getByText(/awaiting WePrep rate card/i)).toHaveCount(0);
    await expect(card.getByText(/no rate is quoted until/i)).toHaveCount(0);
  });
});