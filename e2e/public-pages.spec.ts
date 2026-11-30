/**
 * §PUBLIC MESSAGING B3 · B5 · B6 — THE INNER PUBLIC PAGES — §RETIRED INTO AN ABSENCE
 * GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. That the seven inner public pages (how-it-works,
 * uk-market-access, for-brands, faq, privacy, terms, the assessment) rendered with no
 * uncaught error, took the shell theme in BOTH appearances, had no horizontal overflow,
 * and published no red-line claim — plus the custom 404 for an unknown address.
 *
 * §PHASE A3-2b removed the shop-front from this store, so those pages, the navigation
 * owner and the custom 404 are gone. This spec is REWRITTEN into an absence guard
 * (rule 08), not deleted: it proves the pages are gone and that BOTH a former page
 * address and an unknown address land on the sign-in screen — which is the honest
 * replacement for the old "an unknown address renders the 404" contract.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_CLAIM_RED_LINES } from '../src/config/positioning';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

const REMOVED_ADDRESSES = [
  '/how-it-works',
  '/uk-market-access',
  '/for-brands',
  '/faq',
  '/privacy',
  '/terms',
  '/explore-uk-market-fit',
];

const RED_LINES = PUBLIC_CLAIM_RED_LINES.flatMap((family) =>
  family.patterns.map((source) => ({ family: family.id, re: new RegExp(source, 'i') }))
);

test.describe('§PHASE A3-2b — the inner public pages are GONE', () => {
  test('the marketing tree and the custom 404 are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/components/marketing'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/components/marketing/NotFound.tsx'))).toBe(false);
  });

  test('the red-line owner survives (the claims gate still reads it)', () => {
    expect(RED_LINES.length).toBeGreaterThan(0);
    expect(PUBLIC_CLAIM_RED_LINES.length).toBeGreaterThanOrEqual(8);
  });

  for (const address of REMOVED_ADDRESSES) {
    test(`${address} lands on the sign-in screen and publishes no red-line claim`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await page.goto(address, { waitUntil: 'domcontentloaded' });
      await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });

      /* The sign-in screen's own copy must be free of the declared red lines. */
      const body = await page.locator('body').innerText();
      const hits = RED_LINES.filter((r) => r.re.test(body)).map((r) => r.family);
      expect(hits, `red-line claims on ${address}: ${hits.join(', ')}`).toEqual([]);

      expect(errors).toEqual([]);
    });
  }

  test('an unknown address lands on the sign-in screen too (the 404 replacement)', async ({ page }) => {
    await page.goto('/this-page-does-not-exist', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
  });
});
