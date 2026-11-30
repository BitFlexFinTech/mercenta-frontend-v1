/**
 * §CG — THE CONVERSION GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * WHAT THIS SPEC USED TO PROVE. Seven browser legs against the partner application form
 * rendered INSIDE the platform store: a filled honeypot refused and nothing recorded; a
 * submission faster than the declared minimum refused; per-field refusals announced with
 * `role="alert"` and `aria-invalid`; the missing phone refused under its own control; a
 * duplicate recorded ONCE; and a submission that never waits for a hanging third-party
 * link check.
 *
 * §PHASE A3-2b removed the shop-front from this store (decision D3). The form was a
 * shop-front surface, so it left with the split — `src/components/auth/PartnerApplicationForm.tsx`
 * is gone and the sign-in screen's `Request Partner Access` control is now an EXTERNAL link
 * to the shop-front's own address. A browser spec cannot drive a component that is not in
 * this store, so this file is REWRITTEN into an absence guard (rule 08), not deleted.
 *
 * WHAT IT PROVES NOW, honestly:
 *   1. the form component is ABSENT from this store;
 *   2. the sign-in screen still offers the applicant a way to apply — as an off-store link,
 *      not an inline form — so the applicant is never trapped on the sign-in screen;
 *   3. the DATA CONTRACT the form delegated to survives here and is unchanged: the SSOT
 *      still declares the honeypot, the minimum fill time, the duplicate window and the
 *      verification promise. The domain half of the gate (`scripts/validate-conversion-gate.mjs`,
 *      123 assertions) exercises that contract directly.
 *
 * The seven browser legs now belong to the shop-front's own spec, where the form lives.
 */
import { test, expect } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { APPLICATION_SPAM_POLICY, APPLICATION_VERIFICATION_PROMISE } from '../src/config/partnerApplication';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

test.describe('§CG — the conversion gate is GONE from this store; its contract survives', () => {
  test('the form component and its link verifier are absent from this store', () => {
    expect(existsSync(join(ROOT, 'src/components/auth/PartnerApplicationForm.tsx'))).toBe(false);
    expect(existsSync(join(ROOT, 'src/lib/verification/linkVerifier.ts'))).toBe(false);
  });

  test('the DATA CONTRACT the form delegated to survives, unchanged', () => {
    /* The honeypot field name, the minimum fill time, the duplicate window and the
       verification promise are all still owned by the SSOT. */
    expect(APPLICATION_SPAM_POLICY.honeypot.fieldName).toBe('company_fax');
    expect(APPLICATION_SPAM_POLICY.minFillMs).toBeGreaterThan(0);
    expect(APPLICATION_SPAM_POLICY.duplicate.windowMs).toBeGreaterThan(0);
    expect(APPLICATION_VERIFICATION_PROMISE.verificationNeverBlocksSubmission).toBe(true);
    expect(APPLICATION_VERIFICATION_PROMISE.verificationIsLive).toBe(true);
  });

  test('the sign-in screen still offers a way to apply — as an OFF-STORE link', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    await page.goto('/login', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });

    /* The control exists and leaves the store: it is an anchor whose href is the
       shop-front origin, not an in-page form. */
    const apply = page.getByRole('link', { name: 'Request Partner Access' });
    await expect(apply).toBeVisible({ timeout: 10000 });
    const href = await apply.getAttribute('href');
    expect(href).toBeTruthy();
    expect(href).toMatch(/^https?:\/\//);

    /* No application form is rendered anywhere on this screen. */
    await expect(page.locator('input[placeholder*="registered business name"]')).toHaveCount(0);
    await expect(page.locator('[data-cg-honeypot]')).toHaveCount(0);

    expect(errors).toEqual([]);
  });

  test('the former in-store application address never renders a form', async ({ page }) => {
    await page.goto('/partner-application', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.locator('input[placeholder*="registered business name"]')).toHaveCount(0);
  });
});
