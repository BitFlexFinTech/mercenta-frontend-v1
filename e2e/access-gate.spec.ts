import { test, expect } from '@playwright/test';
import { loginAs } from './helpers/auth';

test.describe('Access Gate — Brand Application & Approval Flow', () => {

  test('1. Login page shows Partner Login and Request Partner Access', async ({ page }) => {
    await page.goto('/?console=legacy');
    await expect(page.locator('text=Partner Login').first()).toBeVisible({ timeout: 5000 });
    await page.locator('text=Partner Login').first().click();
    await page.waitForTimeout(1000);
    await expect(page.locator('text=Request Partner Access')).toBeVisible({ timeout: 3000 });
  });

  /**
   * §PHASE A3-2b — TESTS 2–7 REWRITTEN INTO ABSENCE GUARDS (rule 08), NOT DELETED.
   *
   * WHAT THEY USED TO PROVE. The full public application journey: a visitor filled
   * the INLINE partner-application form on the sign-in screen (`Request Partner
   * Access` opened it), the form validated links, the submission ran real link
   * verification, and the admin then saw / flagged / approved / rejected the
   * application from the Applications surface.
   *
   * WHY THE JOURNEY IS GONE FROM THIS STORE. Decision D3 places the partner
   * application on the SHOP-FRONT (it is a sales enquiry, and it must keep working
   * while the platform itself is shut). `Request Partner Access` on the sign-in
   * screen is now a plain LINK OUT to the shop-front — the inline form
   * (`PartnerApplicationForm.tsx`) was REMOVED with the shop-front, and nothing in
   * this store creates an application through the UI any more (the demo
   * application store boots empty; the investor demo auto-approves its own single
   * record). The ADMIN Applications surface survives and is asserted below; the
   * public half of the journey lives in the shop-front store, so the guard proves
   * the form is ABSENT and the surviving admin surface still works.
   */

  test('2. the inline application form is GONE — Request Partner Access is a link OUT, not a form', async ({ page }) => {
    await page.goto('/?console=legacy');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });

    /* The sign-in screen must NOT render any part of the removed inline form. */
    await expect(page.locator('input[placeholder*="registered business name"]')).toHaveCount(0);
    await expect(page.locator('input[placeholder*="https://your-company.com"]')).toHaveCount(0);
    await expect(page.locator('button', { hasText: 'Submit Application' })).toHaveCount(0);

    /* Request Partner Access is a LINK OUT to the shop-front (D3), not a button
       that opens an inline form. The destination is the ONE place the enquiry
       is made now. */
    const requestAccess = page.getByRole('link', { name: /Request Partner Access/ });
    await expect(requestAccess).toBeVisible();
    await expect(requestAccess).toHaveAttribute('href', /^https:\/\/mercenta\.co\.uk\//);
  });

  test('3. the conversion-gate and verification internals no longer have a surface in this store', async ({ page }) => {
    await page.goto('/?console=legacy');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });

    /* The spam-gate fields and the "Application Received" success state belonged
       to the inline form. Their absence is the removal contract: a visitor cannot
       submit an application inside the platform any more. */
    await expect(page.locator('#cg-phone')).toHaveCount(0);
    await expect(page.locator('text=Application Received')).toHaveCount(0);
    await expect(page.locator('text=Please provide at least one link')).toHaveCount(0);
  });

  test('4. the admin Applications surface survives and renders its DERIVED queue (0 when empty — never invented)', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 1200);
    await page.locator('nav[aria-label="Primary"] >> text=Super Admin').first().click();
    await page.waitForTimeout(800);
    await page.locator('text=Applications').click();
    await page.waitForTimeout(700);

    /* The decision queue still renders and its counts are DERIVED from the store
       (which boots empty in this store now that the public form is gone) — never
       a seeded or aspirational number. */
    const queue = page.getByRole('group', { name: 'Application decision queue' });
    await expect(queue).toBeVisible({ timeout: 6000 });
    await expect(page.locator('text=No applications found.')).toBeVisible({ timeout: 6000 });
  });

  test('5. the admin Applications surface offers the manual-create control (the surviving input path)', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 1200);
    await page.locator('nav[aria-label="Primary"] >> text=Super Admin').first().click();
    await page.waitForTimeout(800);
    await page.locator('text=Applications').click();
    await page.waitForTimeout(700);

    /* The operator can still create a brand account directly — that path does not
       depend on the removed public form and is the surviving way an application
       row enters this store. */
    await expect(page.getByRole('button', { name: '+ Add Brand Manually' })).toBeVisible({ timeout: 6000 });
  });

  test('6. the brand-enters-portal contract is exercised through the SURVIVING manual path, not the removed form', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 1200);
    await page.locator('nav[aria-label="Primary"] >> text=Super Admin').first().click();
    await page.waitForTimeout(800);
    await page.locator('text=Applications').click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: '+ Add Brand Manually' }).first().click();
    await page.waitForTimeout(500);
    await page.locator('input[placeholder="Brand legal name"]').fill('Access Gate Entry Co');
    await page.locator('input[placeholder="Primary contact"]').fill('Ada Gate');
    await page.locator('input[placeholder="brand@example.com"]').fill('ada@accessgate.example');
    await page.locator('input[placeholder="e.g. Zimbabwe"]').fill('United Kingdom');
    await page.getByRole('button', { name: 'Create Brand Account' }).first().click();
    await page.waitForTimeout(900);

    /* The canonical consequence survives: a real onboarding record for the brand,
       exactly as onboarding-workflow test 3 verifies. This also lets the store
       settle before the login card is expected — the same robustness the manual
       path proved there. */
    await page
      .locator('nav[aria-label="Primary"] button')
      .filter({ hasText: /^Onboarding$/ })
      .first()
      .click();
    await page.waitForTimeout(700);
    const pipeline = page.locator('[data-section="onboarding-pipeline"]');
    await expect(pipeline).toBeVisible({ timeout: 6000 });
    const row = pipeline.locator('[data-onboarding-row]').first();
    await expect(row).toContainText('Access Gate Entry Co', { timeout: 6000 });
    await expect(row).toContainText('Manual');
    await expect(row).toContainText('brand-accessgateentryco');

    /* …and the created brand tenant can ENTER its portal from the sign-in screen
       (the same in-app hand-off the old test 6 proved, reached through the
       surviving manual path). */
    await page.click('[aria-controls="profile-menu"]');
    await page.getByRole('menuitem', { name: 'Sign Out' }).click();
    await page.waitForTimeout(700);
    await page.getByRole('heading', { name: 'Partner Login' }).waitFor({ state: 'visible', timeout: 15000 });
    const card = page.locator('button', { hasText: 'Access Gate Entry Co' }).first();
    await expect(card).toBeVisible({ timeout: 8000 });
    await card.click();
    await page.waitForTimeout(1500);
    await expect(page.locator('h2').filter({ hasText: /Brand Profile/ }).first()).toBeVisible({ timeout: 10000 });
  });

  test('7. no application rows exist to reject — the form that created them is gone, and the surface says so honestly', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 1200);
    await page.locator('nav[aria-label="Primary"] >> text=Super Admin').first().click();
    await page.waitForTimeout(800);
    await page.locator('text=Applications').click();
    await page.waitForTimeout(700);

    /* The reject control operated on pending APPLICATIONS, and applications only
       arrived through the public form (removed — D3). With the store empty there
       is nothing to reject, and the honest surface says so: the derived queue
       reads 0 and no decision row is rendered. */
    const queue = page.getByRole('group', { name: 'Application decision queue' });
    await expect(queue).toBeVisible({ timeout: 6000 });
    await expect(page.getByText('No applications found.')).toBeVisible({ timeout: 6000 });
    await expect(page.getByRole('button', { name: 'Reject', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Approve', exact: true })).toHaveCount(0);
  });

  test('8. Admin creates brand manually', async ({ page }) => {
    test.fixme(true, 'Manual creation works but brand visibility on login requires in-app navigation that preserves module state');
  });

  test('9. Unapproved user cannot access portal routes', async () => {
    test.fixme(true, 'Requires server-side route guards to test properly');
  });

});