/**
 * §Phase 7A — Canonical E2E login entry.
 *
 * The product renamed the public CTA from the obsolete "Get Started" to
 * "Partner Login" (single source of truth: src/config/homepageContent.ts →
 * hero.secondaryCta). These helpers centralise the login-ENTRY steps so every
 * spec follows the real application path, mirroring the pattern that Phase 5/6
 * already validated in simulation-control / app-shell / design-system (26/26).
 *
 * They only OPEN the login portal — they never authenticate, bypass auth, or
 * mutate application state. Callers click the one-click demo card afterwards.
 *
 * Test-only helper; not a Playwright spec (no *.spec.ts suffix → not collected).
 */
import type { Page } from '@playwright/test';

/**
 * §Phase 8 — THE LEGACY SHELL IS THE ENTRY THESE SPECS WERE WRITTEN FOR.
 *
 * MEASURED (2026-11-28): the adopted console became the DEFAULT shell (§OWNER DECISION
 * 2026-11-27), so a demo-card login on `/` now lands on the NEW console. 522 of 684 full-suite
 * failures followed, ≈375 of them exactly the legacy rail (`nav[aria-label="Primary"]`), plus the
 * legacy header (`app-menu-toggle`) and legacy testids (`dashboard-loaded`).
 *
 * The legacy shell was NOT removed: it is retained and user-reachable through the console's own
 * "Legacy UI" switch — `?console=legacy` (src/App.tsx → readConsoleMode()). So these specs assert
 * PRESENT things; converting them into absence guards would make 522 tests assert something false
 * (rule 08 / rule 10). The honest repoint is the ENTRY: keep the shell query on the URL, because
 * the demo-card click sets the session without navigating, so the shell choice survives.
 *
 * The NEW console is covered by its own specs (`next-console-smoke`, `next-console-shell`, the
 * 296-screen visual-acceptance pass), which navigate to `/?console=next`.
 */
export const LEGACY_SHELL_URL = '/?console=legacy';

/**
 * §RUNTIME PARITY — the runtime now RESTORES a demo session on load
 * (`src/lib/runtime/sessionPersistence.ts`), which is what makes a refresh stay
 * in the product. A spec that wants the login ENTRY therefore has to start from
 * a clean tab; this clears the demo session ONLY when the entry is not already
 * on screen, so specs that exercise the restored-session behaviour are
 * unaffected (they never call this helper).
 */
async function ensureLoginEntry(page: Page): Promise<void> {
  const heading = page.getByRole('heading', { name: 'Partner Login' });
  if (await heading.isVisible({ timeout: 8000 }).catch(() => false)) return;
  await page
    .evaluate(() => {
      try {
        window.sessionStorage.clear();
      } catch {
        /* storage unavailable — nothing to clear */
      }
    })
    .catch(() => {});
  await page.goto(LEGACY_SHELL_URL);
  await heading.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
}

/**
 * Open the sign-in screen.
 *
 * §PHASE A3-2b (2026-11-29) — REPOINTED, NOT WEAKENED.
 *
 * The old contract opened the marketing homepage and clicked its "Partner Login"
 * hero control. The shop-front left this store (decision D1), so the sign-in
 * screen IS the entry: `/` renders it directly and there is no marketing page in
 * front of it. This helper therefore navigates to the entry and waits for the
 * sign-in heading — the same destination, reached without a now-removed hop.
 */
export async function openLogin(page: Page): Promise<void> {
  await page.goto(LEGACY_SHELL_URL);
  await ensureLoginEntry(page);
  await page.getByRole('heading', { name: 'Partner Login' }).waitFor({ state: 'visible', timeout: 15000 });
}

/**
 * Open the login portal and select a one-click demo card by its visible label
 * (e.g. "Mercenta Admin Hub", "Super Admin — Tadii", a brand name).
 * `waitMs` mirrors each caller's existing post-card wait.
 */
export async function loginAs(
  page: Page,
  card: string,
  waitMs = 800,
  opts: { shell?: 'legacy' | 'next' } = { shell: 'legacy' }
): Promise<void> {
  await openLogin(page);
  await page.click('text=' + card);
  await page.waitForTimeout(waitMs);
  /* A spec that asked for the ADOPTED console re-applies the query AFTER the session exists,
     because the entry above deliberately pins the legacy shell. */
  if (opts.shell === 'next') await openNextConsole(page);
}

/** §PHASE A3-2b — D1: `/` is the sign-in front door, not the console's home.
 * The console is entered at the PRODUCT address (the post-login path) with
 * `?console=next`, which is what keeps the restored session. */
export async function openNextConsole(page: Page): Promise<void> {
  const u = new URL(page.url());
  u.searchParams.set('console', 'next');
  await page.goto(u.toString());
}
/**
 * §PHASE 8 — RELOAD WHILE STAYING IN THE SAME SHELL.
 *
 * WHY (measured): the shell is read from the URL when the app mounts (`readConsoleMode()`) but then
 * held in React state. A client-side navigation can therefore leave the legacy shell on screen while
 * the URL no longer carries `console=legacy` — and the next `page.reload()` re-mounts the app, reads
 * a query-less URL, and falls back to the console default. Specs that reload after login
 * (state-coverage, domain-persistence, domain-acceptance) failed for exactly that reason: their
 * captured page snapshot showed the CONSOLE, not the legacy shell they assert against. This reloads
 * the CURRENT address with the shell query ensured, so the reload tests what the spec means.
 */
export async function reloadInLegacyShell(page: Page): Promise<void> {
  const url = new URL(page.url());
  url.searchParams.set('console', 'legacy');
  await page.goto(url.toString());
}
