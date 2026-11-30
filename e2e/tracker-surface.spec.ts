/**
 * §PHASE 12 — THE HERO SHIPMENT TRACKER — §RETIRED INTO AN ABSENCE GUARD
 * (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. The owner reported the tracker animation on the
 * public homepage "looks grey and out of place" three times; this spec measured
 * the RENDERED page: no element inside the tracker paints a surface, every word
 * reaches 4.5:1 against what is behind it, the caption is gone, and the showcase
 * is the larger column without pushing the page sideways.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the tracker — a hero
 * element of the public homepage — is GONE. This spec is REWRITTEN into an
 * absence guard (rule 08), not deleted: it proves the tracker surface is absent
 * from the store (the static companion `validate-shipment-tracker-surface.mjs`
 * was already converted the same way) and that no homepage renders it.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TRACKER = '[data-testid="shipment-tracker"]';

test.describe('§PHASE A3-2b — the hero shipment tracker is GONE from this store', () => {
  test('the tracker component and its animation styles are absent from the source', () => {
    expect(existsSync(join(ROOT, 'src/lovable/ShipmentTracker.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing'))).toBe(false);
  });

  test('no tracker element renders anywhere, and the sign-in screen is the entry', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator(TRACKER)).toHaveCount(0);
    /* The tracker's animation classes must not be present on any element. */
    await expect(page.locator('.animate-route-dot')).toHaveCount(0);
    await expect(page.locator('.animate-tracker-ping')).toHaveCount(0);
  });
});

