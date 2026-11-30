/**
 * §Phase 1 — EXPLORE UK MARKET FIT / PRE-AUDIT — §PHASE A3-2b REWRITE.
 *
 * WHAT THIS SPEC USED TO PROVE. The PUBLIC assessment: the homepage carried a
 * primary CTA, the assessment's four progressive steps rendered, required-field
 * validation blocked an incomplete submission, a complete submission ran the
 * research step and produced the UK Opportunity Snapshot (8 sections, 3
 * indicators, a simulation label, honest disclaimers, a deterministic re-run,
 * and no red-line claim), and a Super Admin could see the assessment in the
 * Control Centre and feed a qualified one into acquisition.
 *
 * §PHASE A3-2b removed the shop-front from this store, so the PUBLIC assessment
 * surface (`/explore-uk-market-fit`, the `ukmf-*` form) is GONE. The ENGINE
 * survives (`src/lib/preaudit/`, `src/config/ukMarketFit.ts`) and the Control
 * Centre pre-audit queue — the founder's side of the same feature — still
 * renders, seeded deterministically. This spec is REWRITTEN (rule 08), not
 * deleted:
 *   · tests 1–8 become ABSENCE GUARDS proving the public surface is gone;
 *   · test 9 keeps proving the founder-side contract — the seeded queue renders
 *     in the Control Centre, and its rows carry the honest fail-closed states.
 *
 * Dev server started by playwright.config.ts (npm run dev, :5184).
 */
import { test, expect, type Page } from '@playwright/test';
import { loginAs } from './helpers/auth';

const SHOTS = 'test-screenshots/uk-market-fit';

/** External provider calls that are NOT our own dev server or a static asset. */
function watchForExternalCalls(page: Page): string[] {
  const externalCalls: string[] = [];
  page.on('request', (req) => {
    const url = req.url();
    const isDev = url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1');
    const isWs = url.startsWith('ws://') || url.startsWith('wss://');
    const isStatic =
      /\.(woff2?|css|png|jpe?g|svg|ico)(\?|$)/.test(url) ||
      url.includes('gstatic.com') ||
      url.includes('fonts.g');
    if (!isDev && !isWs && !isStatic) externalCalls.push(url);
  });
  return externalCalls;
}

/** A Rules-of-Hooks violation or any runtime crash passes typecheck and build. */
function watchForPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(String(err.message ?? err)));
  return errors;
}

test.describe('Explore UK Market Fit — the PUBLIC assessment surface is GONE', () => {
  test('1. the former public route lands on the sign-in entry, not an assessment', async ({ page }) => {
    const pageErrors = watchForPageErrors(page);
    const externalCalls = watchForExternalCalls(page);
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('uk-market-fit-surface')).toHaveCount(0);
    await expect(page.getByTestId('ukmf-brand-name')).toHaveCount(0);
    expect(pageErrors, pageErrors.join(' | ')).toEqual([]);
    expect(externalCalls, externalCalls.join(' | ')).toEqual([]);
  });

  test('2. the assessment form and its four steps do not render anywhere', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('uk-market-fit-steps')).toHaveCount(0);
    await expect(page.getByTestId('uk-market-fit-step-identity')).toHaveCount(0);
    await expect(page.getByTestId('uk-market-fit-next')).toHaveCount(0);
  });

  test('3. the homepage no longer carries the "Explore Market Fit" primary CTA', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('home-hero')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Explore Market Fit/ })).toHaveCount(0);
  });

  test('4. the progressive collection result (8 sections, 3 indicators, simulation label) is absent', async ({ page }) => {
    /* The snapshot surface was the outcome of the public form; with the form gone
       there is no result to render. Each named part is pinned absent. */
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    for (const id of [
      'uk-indicator-catalogue_eligibility',
      'uk-indicator-commercial_opportunity',
      'uk-indicator-supply_viability',
      'uk-snapshot-uk_market_presence',
      'uk-snapshot-product_opportunity',
      'uk-snapshot-recommended_next_step',
      'uk-market-fit-simulation-badge',
      'uk-market-fit-qualification',
    ]) {
      await expect(page.getByTestId(id)).toHaveCount(0);
    }
  });

  test('5. no result surface renders a prohibited promise or a disclaimer', async ({ page }) => {
    /* The disclaimers and the no-promise copy lived on the public result page. */
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('uk-market-fit-result')).toHaveCount(0);
    await expect(page.getByText(/not a promise of/)).toHaveCount(0);
    await expect(page.getByText(/nothing here creates a relationship/)).toHaveCount(0);
  });

  test('6. the result offers no review-request and no audited next step', async ({ page }) => {
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('ukmf-review-email')).toHaveCount(0);
    await expect(page.getByTestId('uk-market-fit-request-review')).toHaveCount(0);
    await expect(page.getByText(/Review requested/)).toHaveCount(0);
  });

  test('7. no restart/re-run control exists (the deterministic re-run surface is gone)', async ({ page }) => {
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId('uk-market-fit-restart')).toHaveCount(0);
    await expect(page.getByTestId('uk-market-fit-submit')).toHaveCount(0);
  });

  test('8. the rendered page publishes no red-line claim (read from the sign-in screen)', async ({ page }) => {
    /* §B6's gate was a scan of the RENDERED result. There is no public result any
       more; the scan now runs on the page the store actually serves — the sign-in
       entry — and must still be clean, because the same red-line owner
       (`src/config/positioning.ts` §11) binds whatever renders. The patterns are
       read from that owner at import time; the scan itself is over the live page. */
    const { PUBLIC_CLAIM_RED_LINES } = await import('../src/config/positioning');
    const redLines = PUBLIC_CLAIM_RED_LINES.flatMap((family) =>
      family.patterns.map((source) => ({ family: family.id, re: new RegExp(source, 'i') }))
    );
    await page.goto('/explore-uk-market-fit');
    await expect(page.getByRole('heading', { name: 'Partner Login' })).toBeVisible({ timeout: 15000 });
    const body = await page.locator('body').innerText();
    const hits = redLines.filter((r) => r.re.test(body)).map(
      (r) => `${r.family}:${r.re.source} :: ${r.re.exec(body)?.[0]}`
    );
    expect(hits, `red-line claims rendered on the sign-in screen:\n${hits.join('\n')}`).toEqual([]);
    /* The internal research plumbing must not leak either. */
    expect(body).not.toContain('preaudit-mock-research');
  });
});

test.describe('Explore UK Market Fit — founder visibility (the SURVIVING side)', () => {
  test('9. the Control Centre pre-audit queue renders with its seeded, honest rows', async ({ page }) => {
    /* §PHASE A3-2b — REPOINTED (rule 08). The old test ran the PUBLIC assessment to
       create a record, then entered the Control Centre to see it. The public form
       is gone; the Control Centre pre-audit queue survives and is seeded
       deterministically (the commercial-readiness demo, via the canonical store).
       The founder-side contract — the queue renders and every row carries an
       honest, machine-readable state — is what remains, and it is asserted here. */
    const externalCalls = watchForExternalCalls(page);
    const pageErrors = watchForPageErrors(page);

    await loginAs(page, 'Super Admin — Tadii', 1400);
    /* The legacy shell is what `loginAs` pins; the Control Centre is reached
       through its own nav item (probe-verified: the queue renders there). */
    await page.locator('nav[aria-label="Primary"]').locator('text=Control Centre').first().click();
    await expect(page.getByRole('heading', { name: 'Control Centre' })).toBeVisible({ timeout: 8000 });
    await page.getByRole('tab', { name: 'Acquisition' }).click();

    /* The pre-audit queue is real: it has rows (seeded), and its section states
       what it is. */
    const rows = page.locator('[data-testid^="control-preaudit-row-"]');
    await expect(rows.first()).toBeVisible({ timeout: 8000 });
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);

    /* Every row's status is the honest, machine-readable qualification state —
       never a fake "live" or "ready" claim. The seeded assessments are
       deterministic simulations whose states are what the engine derived. */
    const statuses = await rows.allInnerTexts();
    for (const text of statuses) {
      expect(text.toLowerCase()).toMatch(/needs more information|qualified|ineligible|unqualified/);
    }

    await page.screenshot({ path: `${SHOTS}/05-control-centre-preaudit.png`, fullPage: false });
    expect(pageErrors, pageErrors.join(' | ')).toEqual([]);
    expect(externalCalls, externalCalls.join(' | ')).toEqual([]);
  });

  test('10. RBAC: a brand session never reaches the Control Centre', async ({ page }) => {
    const pageErrors = watchForPageErrors(page);
    await loginAs(page, 'Tapatío', 1500);
    await page.waitForTimeout(800);
    const nav = page.locator('nav[aria-label="Primary"]');
    await expect(nav.locator('text=Control Centre')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('Explore UK Market Fit —');
    expect(pageErrors, pageErrors.join(' | ')).toEqual([]);
  });
});

