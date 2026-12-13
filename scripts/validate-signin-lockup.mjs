#!/usr/bin/env node
/**
 * §R43 (2026-12-13, owner instruction) — GATE: THE SIGN-IN USES THE SUPPLIED WHITE LOCKUP, UNALTERED.
 *
 * WHAT THE OWNER ASKED. "Do not build a wordmark … search for a white or reversed Mercenta lockup …
 * Replace the text-built wordmark only when a supplied file can be used unaltered."
 *
 * WHY THIS GATE EXISTS. A UI asset swap is silent when it regresses: someone re-composes the lockup
 * from a mark + typed text, or copies a DIFFERENT (dark) file in, and nothing complains until a
 * screenshot looks wrong. This gate pins the two facts that make the choice correct:
 *   A. THE ASSET IS THE SUPPLIED WHITE VARIANT — its fills are #FFFFFF (plus the orange full stop),
 *      it uses no `currentColor`, and it carries no dark fill — so it is genuinely "white/reversed".
 *   B. IT IS USED UNALTERED — the file in the app is byte-for-byte identical (sha256) to the brand
 *      pack's own master `Mercenta-Logo-Master-transparent-dark.svg`. If anyone recolours/redraws it,
 *      the hashes stop matching and this FAILS.
 *   C. IT IS ACTUALLY WIRED — `RealSignIn.tsx → SignInLockup` renders it, and the RETIRED composed
 *      lockup (white mark + typed brand name) is GONE (an absent-guard, rule 08).
 *
 * PROVE IT CAN FAIL: point `LOCKUP_IMPORT` at nothing / restore the typed-text lockup → FAIL; then
 * restore the file byte-identical.
 *
 * Run: node scripts/validate-signin-lockup.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const HOMEPAGE = join(ROOT, '..', '1. Mercenta');
const APP_ASSET = join(ROOT, 'src/assets/mercenta-logo-lockup-white.svg');
const MASTER = join(
  HOMEPAGE,
  '0. Company Documents/2. Branding/Mercenta-Brand-Assets/01-logo-masters/svg/Mercenta-Logo-Master-transparent-dark.svg',
);
const SIGNIN = join(ROOT, 'src/components/auth/RealSignIn.tsx');
/* The master's own sha256, pinned from the brand pack (2026-12-13). */
const MASTER_SHA = '61738be2c022d0790f5a766b37fa646e8570cd2340a69efa89ed8f169f65e474';

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};
const sha = (buf) => createHash('sha256').update(buf).digest('hex');

console.log('\n── §R43 SIGN-IN WHITE-LOCKUP GATE ──');

/* A. the shipped asset exists and is genuinely the WHITE variant */
test('the white lockup asset is present', existsSync(APP_ASSET), APP_ASSET);
const svg = existsSync(APP_ASSET) ? readFileSync(APP_ASSET, 'utf8') : '';
test('the lockup is filled WHITE (#FFFFFF)', /fill="#FFFFFF"/i.test(svg));
test('the orange full stop is present (#FF6A00)', /fill="#FF6A00"/i.test(svg));
test('the lockup uses NO currentColor (nothing to recolour)', !/currentColor/i.test(svg));
test(
  'the lockup carries NO dark fill (#000000 absent)',
  !/fill="#000000"/i.test(svg),
);

/* B. it is used UNALTERED — byte-identical to the brand pack's own master */
test('the brand pack master exists to compare against', existsSync(MASTER), MASTER);
let masterSha = '';
if (existsSync(MASTER)) masterSha = sha(readFileSync(MASTER));
test(
  'the app asset is BYTE-IDENTICAL to the brand pack master (used unaltered)',
  masterSha === MASTER_SHA,
  `master sha ${masterSha || '(missing)'} ≠ pinned ${MASTER_SHA}`,
);
test(
  'the app asset hashes to the pinned master sha',
  existsSync(APP_ASSET) && sha(readFileSync(APP_ASSET)) === MASTER_SHA,
);

/* C. it is actually WIRED, and the retired composed lockup is GONE (absence guard) */
const src = existsSync(SIGNIN) ? readFileSync(SIGNIN, 'utf8') : '';
test('RealSignIn imports the white lockup', /import\s+lockupWhite\s+from\s+'@\/assets\/mercenta-logo-lockup-white\.svg'/.test(src));
test('SignInLockup renders the white lockup', /src=\{lockupWhite\}/.test(src));
test('the retired mark import is GONE (no markWhite)', !/mercenta-mark-dark-bg\.svg/.test(src));
test(
  'the retired typed-text lockup is GONE (no inline brand-name span)',
  !/tracking-\[0\.18em\][\s\S]{0,80}\{BRAND_NAME\}/.test(src),
);

console.log(
  `\n${failures === 0 ? 'SIGNIN_LOCKUP_VALIDATION_PASS' : 'SIGNIN_LOCKUP_VALIDATION_FAIL'} — ${checks - failures}/${checks} assertions`,
);
process.exit(failures === 0 ? 0 : 1);
