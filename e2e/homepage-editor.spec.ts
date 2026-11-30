/**
 * §Batch — Homepage Editor — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That an editor in the Super Admin panel could change
 * a hero field on the PUBLIC homepage, preview the draft, publish it, and see the
 * already-mounted public Home reflect the change without a reload.
 *
 * §PHASE A3-2b removed the marketing homepage from this store, so there is no public
 * Home to edit and no Homepage Editor to drive it — `HomepageEditor.tsx` and
 * `homepageContent.ts` are gone. This spec is REWRITTEN into an absence guard
 * (rule 08), not deleted: it proves the editor and its content model are absent, and
 * that the Super Admin panel still opens and still reaches its own dashboard.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loginAs } from './helpers/auth';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§PHASE A3-2b — the Homepage Editor is GONE; the Super Admin panel still works', () => {
  test('the editor and its content model are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/components/admin/HomepageEditor.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/config/homepageContent.ts'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/Home.tsx'))).toBe(false);
  });

  test('the Super Admin panel still opens and reaches its own dashboard', async ({ page }) => {
    await loginAs(page, 'Super Admin — Tadii', 900);

    await page.click('nav[aria-label="Primary"] >> text=Super Admin');
    await page.waitForTimeout(700);

    /* The removed editor must not be offered anywhere in the panel. */
    await expect(page.locator('text=Homepage Editor')).toHaveCount(0);
    /* The panel itself is still real: its own heading is on screen. */
    await expect(page.getByRole('heading', { name: /Super Admin/i }).first()).toBeVisible({ timeout: 6000 });
  });
});