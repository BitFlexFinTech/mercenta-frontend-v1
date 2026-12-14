#!/usr/bin/env node
/**
 * §BATCH B (2026-12-13) — GATE: A RESTORED SESSION MUST SURVIVE A RELOAD.
 *
 * THE DEFECT THIS CLOSES. The boot-restore effect in `src/context/GlobalStateContext.tsx` set
 * `session`, `role` and `environment` from the persisted Supabase session — but NOT
 * `operatingVertical`. `src/App.tsx` renders a workspace only when BOTH `session` AND
 * `operatingVertical` are truthy, so on every RELOAD the restored session was discarded and the
 * sign-in was shown again: a brand could never stay signed in. Proved on the DEPLOYED bundle by the
 * Playwright click-through (`e2e/deployed-app-test-brand.spec.ts`, homepage repo): after reload the
 * page was the sign-in form.
 *
 * WHY THIS GATE EXISTS. A source-text assertion is cheap and it pins the exact contract that failed:
 * the two session-establishing paths — the interactive sign-in and the boot restore — must set the
 * SAME state, or one of them leaves the app stuck at the sign-in. Without it, the next refactor
 * re-introduces the asymmetry silently (nothing else reads `operatingVertical` in the restore path).
 *
 * PROVE IT CAN FAIL: remove the `setOperatingVertical` call from the restore effect → FAIL; restore
 * byte-identical.
 *
 * Run: node scripts/validate-session-restore.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const CTX = readFileSync(join(ROOT, 'src/context/GlobalStateContext.tsx'), 'utf8');
const APP = readFileSync(join(ROOT, 'src/App.tsx'), 'utf8');

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §BATCH B SESSION-RESTORE GATE ──');

/* The app root requires BOTH session and operatingVertical to render a workspace. */
test(
  'App.tsx gates the workspace on session AND operatingVertical',
  /if \(!session \|\| !operatingVertical\)/.test(APP),
);

/* The boot-restore effect must set the vertical, exactly like the interactive sign-in. */
const restoreBlock = CTX.slice(
  CTX.indexOf('restore a REAL session on boot'),
  CTX.indexOf('const value: AppState'),
);
test('the boot-restore effect exists', restoreBlock.includes('loadPlatformSession()'));
test(
  'the boot-restore effect sets operatingVertical',
  /setOperatingVertical\(/.test(restoreBlock),
  'the restore path must set the vertical or the app falls back to the sign-in',
);
test(
  'the boot-restore effect sets the session WITH the vertical',
  /setSession\(\{ \.\.\.restored, operatingVertical: vertical \}\)/.test(restoreBlock),
);
test(
  'the vertical defaults to core (matching the interactive sign-in)',
  /restored\.operatingVertical \?\? ?'core'/.test(restoreBlock),
);

/* PARITY — both session paths set the vertical, so neither can drift. */
const signInBlock = CTX.slice(CTX.indexOf('const signInWithCredentials = useCallback'), CTX.indexOf('One-click demo login pinned'));
test(
  'the interactive sign-in also sets operatingVertical (parity)',
  /setOperatingVertical\(lockedVertical\)/.test(signInBlock),
);

/* ── §R45 (2026-12-14) — A VERIFIED SIGN-IN IS NEVER DISCARDED BY A DEMO-SEED MISS ─────────────
 *
 * `restoreBrandState` rebuilds a brand's workspace from the DEMO/SEED sources and, when the tenant
 * is not among them, used to CLEAR the session and send the user to the front door. That is right on
 * the demo host, where the seed IS the source of truth. But on `app` the brand's own database is the
 * source of truth, so EVERY real brand — and the two TEST brands — fell into that branch: proved on
 * the LIVE app by `e2e/deployed-probe-r45.spec.ts`, which showed the address `/brand/overview` and an
 * intact stored session BEFORE a reload, and `/` with the sign-in AFTER it.
 *
 * The branch must therefore be guarded by `isRealAuthAvailable()`: when the tenant came from a
 * SIGNATURE-VERIFIED token it is authoritative for WHETHER the user is signed in, and the brand
 * record only decides WHAT they see. The demo behaviour is deliberately unchanged.
 *
 * PROVE IT CAN FAIL: delete the guard, or move it AFTER `clearPersistedSession()` → FAIL; restore
 * byte-identical. (Verified end to end on 2026-12-14: with the guard removed the local build under
 * the real address failed the reload spec; with it restored, the same spec passed.)
 */
const restoreBrandBlock = CTX.slice(
  CTX.indexOf('const restoreBrandState = useCallback'),
  CTX.indexOf('Only a session that came from persistence is re-hydrated'),
);
test('the brand-state restore path exists', restoreBrandBlock.includes('restoreBrandState'));
/**
 * The CORE branch only. `restoreBrandState` also has a `talent_commerce` branch that legitimately
 * clears the session, and it comes FIRST in the file — so anchoring on the whole block would match
 * the wrong `clearPersistedSession()` and assert nothing about the branch this defect lives in.
 */
const coreBranch = restoreBrandBlock.slice(
  restoreBrandBlock.indexOf('demoData.ALL_DEMO_BRANDS.some'),
);
test(
  'the CORE (non-talent) brand branch was located (an anchor that matches nothing is a FAILURE)',
  coreBranch.length > 0,
);
const guardAt = coreBranch.indexOf('if (isRealAuthAvailable()) {');
const clearAt = coreBranch.indexOf('clearPersistedSession();');
test(
  'a VERIFIED session is NOT discarded when the tenant is missing from the demo seed',
  guardAt > -1 && clearAt > -1 && guardAt < clearAt,
  'the isRealAuthAvailable() guard must come BEFORE clearPersistedSession()',
);
test(
  'the guard RETURNS, so it cannot fall through to the sign-out branch',
  guardAt > -1 && /if \(isRealAuthAvailable\(\)\) \{[\s\S]{0,500}?return;/.test(coreBranch),
);
test(
  'the DEMO behaviour is unchanged (an unknown SEED tenant still goes to the front door)',
  /clearPersistedSession\(\);\s*\n\s*setSession\(null\);/.test(coreBranch) &&
    /setEnvironment\('home'\)/.test(coreBranch),
);

console.log(
  `\n${failures === 0 ? 'SESSION_RESTORE_VALIDATION_PASS' : 'SESSION_RESTORE_VALIDATION_FAIL'} — ${checks - failures}/${checks} assertions`,
);
process.exit(failures === 0 ? 0 : 1);
