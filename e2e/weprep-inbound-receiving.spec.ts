/**
 * §W-3 — INBOUND RECEIVING WORKFLOW — BROWSER VERIFICATION.
 *
 * The `validate-w3-inbound-receiving.mjs` validator proves the DOMAIN and the
 * GATE. This spec proves the SAME behaviour is actually PRESENT in the running
 * product, on the Astonish (Mercenta-managed, WePrep-routed) in-transit
 * consignment PO-9201:
 *   1  admin: the receiving gate shows "Expected at WePrep" and the gate
 *      statement; a direct milestone advance into the destination is REFUSED
 *      with a surfaced, audited refusal;
 *   2  admin: the full workflow — receiving report → review → verified →
 *      authorise dispatch — then makes the same milestone advance SUCCEED;
 *   3  admin: the discrepancy path — report ≠ expected → review records a
 *      discrepancy → authorised exception → dispatch authorised;
 *   4  brand (Astonish): the SAME record reads read-only — status, statement
 *      and NO control;
 *   5  brand (Tapatío, direct arrangement): the gate is honestly
 *      not-applicable.
 */
import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

/** The WePrep-routed in-transit consignment (Astonish, PO-9201, sea transit). */
const ASTONISH_SHIPMENT = 'shipment-po-lifecycle-brand-astonish-1';
/** The direct-arrangement in-transit consignment (Tapatío, PO-9211). */
const TAPATIO_SHIPMENT = 'shipment-po-lifecycle-brand-tapatio-1';

async function openAdminLogistics(page: any) {
  await loginAs(page, 'Mercenta Admin Hub', 1100);
  await page.click('nav[aria-label="Primary"] >> text=Logistics Hub');
  await page.waitForTimeout(1300);
}

async function openBrandLogistics(page: any, card: string) {
  await loginAs(page, card, 1100);
  await page.click('nav[aria-label="Primary"] >> text=Logistics Hub');
  await page.waitForTimeout(1300);
}

async function selectAstonishConsignment(page: any) {
  // Click the PO-9201 row in the per-brand shipments table (row click selects).
  await page.click(`table[data-table="logistics-brand-astonish"] >> text=PO-9201`);
  await page.waitForTimeout(500);
  await expect(page.getByTestId('inbound-receiving-panel').first()).toBeVisible({ timeout: 6000 });
}


test.describe('§W-3 — inbound receiving workflow', () => {
  test('1. admin — gate open at expected; milestone advance into destination is REFUSED', async ({
    page,
  }) => {
    await openAdminLogistics(page);
    await selectAstonishConsignment(page);
    const panel = page.getByTestId('inbound-receiving-panel').first();

    await expect(panel.getByRole('status', { name: 'Expected at WePrep' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('inbound-receiving-statement')).toContainText(
      /cannot be approved for onward dispatch/
    );
    // No dispatch authorisation control while the gate is open.
    await expect(page.getByRole('button', { name: /Authorise onward dispatch/ })).toHaveCount(0);

    // Direct milestone advance into the destination is refused in the carrier console.
    const consoleRow = page
      .locator('table[data-table="carrier-manifest"] tr', { hasText: 'PA-PO-9201' })
      .first();
    await consoleRow.locator('select').first().selectOption('destination_fc');
    await expect(page.getByText(/onward dispatch refused/).first()).toBeVisible({ timeout: 5000 });
    // The milestone did NOT move.
    await expect(consoleRow.getByRole('status', { name: 'Sea Transit' })).toBeVisible();
  });

  test('2. admin — full verified workflow unlocks the milestone advance', async ({ page }) => {
    await openAdminLogistics(page);
    await selectAstonishConsignment(page);
    const panel = page.getByTestId('inbound-receiving-panel').first();

    // The expected count comes from the PO's OWN line items — read it, do not invent it.
    const expected = parseInt(
      (await page.getByTestId('inbound-receiving-expected').innerText()).trim(),
      10
    );
    expect(Number.isFinite(expected) && expected > 0).toBe(true);

    // 1) Record WePrep's receiving report (matching count).
    await page.getByTestId('inbound-receiving-units').fill(String(expected));
    await page.getByTestId('inbound-receiving-ref').fill('WEP-REC-2026-1201');
    await page.getByTestId('inbound-receiving-reason').fill('WePrep receiving report received (e2e)');
    await page.getByTestId('inbound-receiving-submit').click();
    await expect(panel.getByRole('status', { name: 'Receiving report submitted' })).toBeVisible({ timeout: 5000 });

    // 2) Open Mercenta review.
    await panel.getByTestId('inbound-receiving-reason').fill('Review opened (e2e)');
    await panel.getByTestId('inbound-receiving-open-review').click();
    await expect(panel.getByRole('status', { name: 'Under Mercenta review' })).toBeVisible({ timeout: 5000 });

    // 3) Resolve review — verified (no discrepancy).
    await panel.getByTestId('inbound-receiving-reason').fill('Quantities verified against report (e2e)');
    await panel.getByTestId('inbound-receiving-verify').click();
    await expect(panel.getByRole('status', { name: 'Verified — no open discrepancy' })).toBeVisible({ timeout: 5000 });

    // 4) Authorise onward dispatch.
    await panel.getByTestId('inbound-receiving-reason').fill('Dispatch authorised after verification (e2e)');
    await panel.getByTestId('inbound-receiving-authorise-dispatch').click();
    await expect(panel.getByRole('status', { name: 'Dispatch authorised' })).toBeVisible({ timeout: 5000 });

    // 5) The same milestone advance now SUCCEEDS (no refusal, status moves).
    const consoleRow = page
      .locator('table[data-table="carrier-manifest"] tr', { hasText: 'PA-PO-9201' })
      .first();
    await consoleRow.locator('select').first().selectOption('destination_fc');
    await expect(page.getByText(/onward dispatch refused/)).toHaveCount(0);
    await expect(consoleRow.getByRole('status', { name: 'Delivered to Destination FC' })).toBeVisible({ timeout: 5000 });
  });

  test('3. admin — discrepancy path: report mismatch → exception authorised → dispatch', async ({
    page,
  }) => {
    await openAdminLogistics(page);
    await selectAstonishConsignment(page);
    const panel = page.getByTestId('inbound-receiving-panel').first();

    const expected = parseInt(
      (await page.getByTestId('inbound-receiving-expected').innerText()).trim(),
      10
    );

    // Record a SHORT receiving report (a genuine discrepancy).
    await page.getByTestId('inbound-receiving-units').fill(String(Math.max(0, expected - 120)));
    await page.getByTestId('inbound-receiving-reason').fill('WePrep reports a shortfall (e2e)');
    await page.getByTestId('inbound-receiving-submit').click();
    await expect(panel.getByRole('status', { name: 'Receiving report submitted' })).toBeVisible({ timeout: 5000 });

    await panel.getByTestId('inbound-receiving-reason').fill('Review opened (e2e)');
    await panel.getByTestId('inbound-receiving-open-review').click();
    await expect(panel.getByRole('status', { name: 'Under Mercenta review' })).toBeVisible({ timeout: 5000 });

    // The mismatch means dispatch is BLOCKED until resolution or an authorised exception.
    await panel.getByTestId('inbound-receiving-reason').fill('Short by 120 units — discrepancy recorded (e2e)');
    await panel.getByTestId('inbound-receiving-flag-discrepancy').click();
    await expect(panel.getByRole('status', { name: 'Discrepancy — needs resolution or authorised exception' })).toBeVisible({ timeout: 5000 });
    await expect(page.getByRole('button', { name: /Authorise onward dispatch/ })).toHaveCount(0);

    // An authorised exception opens the gate.
    await panel.getByTestId('inbound-receiving-reason').fill('Shortage accepted as authorised exception (e2e)');
    await panel.getByTestId('inbound-receiving-authorise-exception').click();
    await expect(panel.getByRole('status', { name: 'Exception authorised' })).toBeVisible({ timeout: 5000 });

    await panel.getByTestId('inbound-receiving-reason').fill('Dispatch authorised under exception (e2e)');
    await panel.getByTestId('inbound-receiving-authorise-dispatch').click();
    await expect(panel.getByRole('status', { name: 'Dispatch authorised' })).toBeVisible({ timeout: 5000 });
  });

  test('4. brand (Astonish) — the SAME record is read-only', async ({ page }) => {
    await openBrandLogistics(page, 'Astonish');
    await page.click(`[data-testid="logistics-row-${ASTONISH_SHIPMENT}"]`);
    await page.waitForTimeout(500);
    const panel = page.getByTestId('inbound-receiving-panel').first();
    await expect(panel).toBeVisible({ timeout: 6000 });
    await expect(panel.getByRole('status', { name: 'Expected at WePrep' })).toBeVisible();
    await expect(page.getByTestId('inbound-receiving-statement')).toContainText(
      /cannot be approved for onward dispatch/
    );
    // Read-only: no control, no submit, no authorise action anywhere.
    await expect(page.getByTestId('inbound-receiving-admin')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Record receiving report/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Authorise onward dispatch/ })).toHaveCount(0);
  });

  test('5. brand (Tapatío, direct) — the receiving gate is honestly not-applicable', async ({
    page,
  }) => {
    await openBrandLogistics(page, 'Tapatío');
    await page.click(`[data-testid="logistics-row-${TAPATIO_SHIPMENT}"]`);
    await page.waitForTimeout(500);
    const panel = page.getByTestId('inbound-receiving-panel').first();
    await expect(panel).toBeVisible({ timeout: 6000 });
    await expect(page.getByTestId('inbound-receiving-not-applicable')).toContainText(
      /not routed through WePrep/
    );
    await expect(page.getByTestId('inbound-receiving-admin')).toHaveCount(0);
  });
});
