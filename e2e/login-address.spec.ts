import { test, expect } from '@playwright/test';

/**
 * §PHASE A3 (2026-11-29) — THE SIGN-IN ADDRESS (`/login`).
 *
 * WHY THIS SPEC EXISTS (rule 07 — a fix with no gate comes back).
 *
 * The sign-in screen used to be a RENDER STATE with NO ADDRESS. `'login'` was
 * reached by clicking “Partner Login” (`openPortal()` → `setEnvironment('login')`),
 * and `syncAddressForEnvironment('login')` deliberately wrote nothing, so the
 * address bar stayed wherever it was. Two real consequences followed:
 *
 *   1. `/login` — the address the platform's OWN registries already declared for
 *      this screen (`src/lib/seo/publicRoutes.ts` → `PRIVATE_ROUTE_PREFIXES`, and
 *      the visual-acceptance manifest) — resolved as an UNKNOWN path and rendered
 *      the MARKETING HOMEPAGE.
 *   2. A refresh off the sign-in screen put the visitor back on `/`, never the
 *      screen they were looking at.
 *
 * A screen you cannot link, bookmark, refresh on or be sent to is not an address.
 * D1 (owner, 2026-11-29): arriving at the platform means you want to sign in.
 *
 * These are the assertions that fail if any of that returns.
 */
test.describe('§PHASE A3 — the sign-in address', () => {
  test('1. the declared /login address renders the sign-in entry', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
  });

  test('2. the address SURVIVES A REFRESH — the whole point of an address', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
  });

  test('3. reaching the entry from the homepage WRITES the sign-in address', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Partner Login' }).first().click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
  });

  test('4. a PRODUCT deep link is NEVER overwritten by the sign-in entry', async ({ page }) => {
    /* The requested destination must survive the sign-in screen, so the one-click
       demo login still lands on it rather than on a generic home. */
    await page.goto('/admin/overview');
    await expect(page).toHaveURL(/\/admin\/overview$/);
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
  });
});
