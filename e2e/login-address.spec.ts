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

  test('3. reaching the entry from the root address WRITES the sign-in address', async ({ page }) => {
    /* §PHASE A3-2b — D1: `/` IS the sign-in entry (there is no marketing homepage in
       this store), and reaching it from the bare root WRITES `/login`, so the screen
       is linkable, refreshable and bookmarkable. Before this change `/` rendered the
       shop-front and `/login` was an unknown path. */
    await page.goto('/');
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

  test('5. signing out returns to the SIGN-IN address, never the shop-front (D1)', async ({ page }) => {
    /* §PHASE A3-2a — a session-less visitor at the platform belongs at the sign-in
       entry. Before this, signing out dumped the operator on `/` — the marketing
       homepage — which is the SHOP-FRONT, not the platform.
       The LEGACY console is used because that is the path the platform's own
       operational specs already exercise, including the SAME profile-menu control
       (§switchTo in deterministic-journey / brand-case-workflow). The behaviour under
       test — which ADDRESS sign-out lands on — is console-independent: it lives in the
       provider, not in a shell. */
    await page.goto('/login?console=legacy');
    await page.click('text=Astonish');
    await expect(page).toHaveURL(/\/brand\//, { timeout: 8000 });
    await page.click('[aria-controls="profile-menu"]');
    await page.getByRole('menuitem', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible();
  });
});
