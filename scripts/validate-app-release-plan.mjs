#!/usr/bin/env node
/**
 * §R38 / OWNER DECISION 1 (2026-12-12) — GATE: NO RELEASE MAY CARRY REAL BRAND DATA WHILE THE APP PROJECT
 * IS ON THE FREE PLAN.
 *
 * WHY THIS EXISTS. The owner decided to start `Mercenta App` on the Free plan (their second free project).
 * A Free project has **NO backups** and is **paused after 7 days of low activity** — so real customer data
 * must not live there. The recorded blocker is: "Upgrade `Mercenta App` to Pro before the first real brand
 * is onboarded". A blocker written only in prose is forgotten; this gate makes it mechanical.
 *
 * WHAT IT CHECKS.
 *   A. THE OWNER FILE EXISTS and parses (`app-releases.json`) — a read of nothing is a FAILURE (rule 10 §5);
 *   B. the app project is declared with a name, a region and a plan, and the plan is one of `free` | `pro`;
 *   C. THE RULE: while the plan is NOT `pro`, NO release may be marked as carrying real brand data;
 *   D. every recorded release carries an id, its milestone, its date, its rollback, and the
 *      carries-real-data flag — a release with no rollback is not a release (owner decision 2);
 *   E. the blocker sentence is RECORDED in `MASTER_TRACKER.md`, and the tracker still matches the homepage
 *      copy byte for byte (one source of truth, not two that drift).
 *
 * PROVE IT CAN FAIL: add a release with `"carriesRealBrandData": true` while the plan is `free` → FAIL with
 * the consequence spelled out; then restore `app-releases.json` byte-identical.
 *
 * Run: node scripts/validate-app-release-plan.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const HOMEPAGE = join(ROOT, '..', '1. Mercenta');
const OWNER = join(ROOT, 'app-releases.json');

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §R38 FREE-PLAN RELEASE GATE ──');

test('app-releases.json exists (a check that finds nothing is a FAILURE)', existsSync(OWNER), OWNER);
let doc = null;
if (existsSync(OWNER)) {
  try {
    doc = JSON.parse(readFileSync(OWNER, 'utf8'));
  } catch (e) {
    test('app-releases.json parses', false, String(e));
  }
}
test('app-releases.json parses', doc !== null);

const app = doc?.appProject;
test('the app project is declared (name, region, plan)', Boolean(app?.name && app?.region && app?.plan),
  JSON.stringify(app ?? null));
const plan = String(app?.plan ?? '');
test('the plan is one of free | pro', plan === 'free' || plan === 'pro', plan || '(absent)');

const blocker = String(app?.blocker ?? '');
test('a blocker sentence is recorded in the owner file', blocker.length > 0);
test('the releases list exists and is an array (an absent key is a FAILURE)',
  Array.isArray(doc?.releases), Array.isArray(doc?.releases) ? `${doc.releases.length} recorded` : 'absent');
const releases = Array.isArray(doc?.releases) ? doc.releases : null;

/* ── C. THE RULE (the reason this gate exists) ───────────────────────────────── */
const real = (releases ?? []).filter((r) => r?.carriesRealBrandData === true);
test(`while the plan is "${plan || '(none)'}", NO release carries real brand data`,
  plan === 'pro' || real.length === 0,
  real.map((r) => `${r.id ?? '(no id)'} carries real data`).join(' · ') || '');

/* ── D. EVERY RELEASE IS COMPLETE (a release with no rollback is not a release) ─ */
const incomplete = (releases ?? []).filter((r) =>
  !r?.id || !r?.milestone || !r?.date || typeof r?.carriesRealBrandData !== 'boolean' || !r?.rollback);
test('every recorded release names its id, milestone, date, rollback and data flag',
  incomplete.length === 0, incomplete.map((r) => r?.id ?? '(no id)').join(', '));

/* ── E. THE BLOCKER IS RECORDED, AND THE TRACKER DOES NOT DRIFT ──────────────── */
const trackerPath = join(ROOT, 'MASTER_TRACKER.md');
const tracker = existsSync(trackerPath) ? readFileSync(trackerPath, 'utf8') : '';
test('MASTER_TRACKER.md exists here', existsSync(trackerPath), trackerPath);
test('the blocker is recorded in MASTER_TRACKER.md',
  blocker.length > 0 && tracker.includes(blocker),
  blocker || '(no blocker text to look for)');
const homeTracker = join(HOMEPAGE, 'MASTER_TRACKER.md');
if (existsSync(trackerPath) && existsSync(homeTracker)) {
  test('the tracker matches the homepage copy byte for byte (one source of truth)',
    readFileSync(trackerPath, 'utf8') === readFileSync(homeTracker, 'utf8'));
}

if (failures > 0) {
  console.log('\nCONSEQUENCE: a real brand\'s data would live in a project that takes NO backups and is');
  console.log('paused after 7 days of low activity. Upgrade the app project to Pro FIRST.');
}
console.log(`\n[app-release-plan] ${checks - failures}/${checks} checks pass · plan "${plan}" · ${releases?.length ?? 0} release(s)`);
console.log(`APP_RELEASE_PLAN_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);
