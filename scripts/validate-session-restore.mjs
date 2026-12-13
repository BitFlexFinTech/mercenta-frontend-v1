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

console.log(
  `\n${failures === 0 ? 'SESSION_RESTORE_VALIDATION_PASS' : 'SESSION_RESTORE_VALIDATION_FAIL'} — ${checks - failures}/${checks} assertions`,
);
process.exit(failures === 0 ? 0 : 1);
