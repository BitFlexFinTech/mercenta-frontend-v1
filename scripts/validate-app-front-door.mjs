#!/usr/bin/env node
/**
 * §R47 (2026-12-13, owner instruction) — GATE: THE APP'S FRONT DOOR IS ALWAYS THE SIGN-IN.
 *
 * THE DEFECT THIS CLOSES. The owner: *"the partner login button is still open the super admin
 * dashboard!"* The marketing site's **Partner Login** button navigates to `https://app.mercenta.co.uk`
 * (the bare front door) — correct. But the app then turned that arrival into a WORKSPACE whenever the
 * browser already held a session, so a staff (Super Admin) browser landed in the **staff console**.
 * Proved read-only: a CLEAN browser at the front door shows the sign-in; the flip needs a session.
 *
 * TWO PLACES did it, and BOTH are pinned here:
 *   1. `resolveInitialRuntime()` — for a bare `/` it returned the RESTORED environment when a
 *      tab-scoped session existed;
 *   2. the provider session-restore effect — the Supabase session is origin-wide (`localStorage`), so
 *      it flipped `/` into the console after load.
 *
 * THE RULE NOW: a bare `/` (no product path declared) ALWAYS resolves to the sign-in. A PRODUCT address
 * (`/admin/…`, `/brand/…`) still restores — so F5 keeps you inside the product, because `signIn` /
 * `setEnvironment` writes that address.
 *
 * PROVE IT CAN FAIL: put the `restored ? … : …` return back in `resolveInitialRuntime` (or delete the
 * `parseProductPath(...) === null` guard) → FAIL; restore byte-identical.
 *
 * Run: node scripts/validate-app-front-door.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const CTX = readFileSync(join(ROOT, 'src/context/GlobalStateContext.tsx'), 'utf8');

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §R47 APP FRONT-DOOR GATE ──');

/* 1. resolveInitialRuntime: the bare-`/` branch is ALWAYS the sign-in. */
const resolver = CTX.slice(CTX.indexOf('function resolveInitialRuntime'), CTX.indexOf('export function AppProvider'));
test('resolveInitialRuntime exists', resolver.length > 0);
test(
  'a bare `/` resolves to the SIGN-IN (environment: login)',
  /if \(!declared\) \{[\s\S]*?return \{ environment:'login', session: null, role: null \};/.test(resolver),
  'the bare-root branch must return the login entry',
);
test(
  'a bare `/` never returns a RESTORED session',
  !/if \(!declared\) \{[\s\S]*?restored\s*\?/.test(resolver),
  'the bare-root branch must not consult the restored session',
);

/* 2. the provider session-restore effect: guarded to product addresses only. */
test(
  'the boot restore is SKIPPED at a non-product address',
  /parseProductPath\(window\.location\.pathname\) === null\) return;/.test(CTX),
  'the provider restore must not run at the front door',
);

/* 3. the product path may still restore (so refresh inside the product works). */
test(
  'a PRODUCT address still restores a session',
  /if \(restored && canAccessEnvironment\(restored\.session!\.tier, declared\.environment\)\)/.test(resolver),
);

/* 4. the documented contract the old code contradicted. */
test(
  'the contract line ("never turn it into a portal") is still present',
  /must never turn it into a portal/.test(CTX),
);

console.log(
  `\n${failures === 0 ? 'APP_FRONT_DOOR_VALIDATION_PASS' : 'APP_FRONT_DOOR_VALIDATION_FAIL'} — ${checks - failures}/${checks} assertions`,
);
process.exit(failures === 0 ? 0 : 1);
