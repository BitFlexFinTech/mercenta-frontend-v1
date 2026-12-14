#!/usr/bin/env node
/**
 * §RELEASE SAFETY (owner message, item 2 — 2026-12-14) — THE index.html SAFETY GATE.
 *
 * THE TWO THINGS THIS PROVES
 *   1. THE ORDER IS ENFORCED IN THE SCRIPT: `deploy-app.sh` runs the referenced-files guard
 *      (`audit-index-refs.mjs`) BEFORE it replaces `index.html`, and it uploads `index.html` LAST —
 *      so a release can never show a site whose files are not all on the server.
 *   2. THE STALLED-UPLOAD CASE IS SIMULATED AND SHOWN SAFE: with a remote map that is MISSING a
 *      file `index.html` references (a partial/stalled upload), the guard REFUSES (exit 1) — the
 *      old site stays live. With the file present it allows the switch-over. This actually RUNS the
 *      guard (esbuild/node), not just reads it.
 *
 * RULE 10 §5 — a check that finds nothing is a FAILURE: a missing script exits NON-ZERO.
 *
 * PROVE IT CAN FAIL: remove the `audit-index-refs.mjs` call from deploy-app.sh → check 1.2 FAILS;
 * or make the guard return 0 when a referenced file is missing → check 2.1 FAILS.
 *
 * Run: node scripts/validate-deploy-index-safety.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync, mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0, failures = 0;
const test = (name, ok, detail = '') => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

console.log('\n── §RELEASE SAFETY · index.html LAST + REFERENCED FILES ──');

const DEPLOY = join(ROOT, 'scripts', 'deploy-app.sh');
const GUARD = join(ROOT, 'scripts', 'audit-index-refs.mjs');
test('1.1 deploy-app.sh exists', existsSync(DEPLOY));
test('1.1b the referenced-files guard exists', existsSync(GUARD));

if (!existsSync(DEPLOY) || !existsSync(GUARD)) {
  console.log(`\nDEPLOY_INDEX_SAFETY_FAIL (${failures} of ${checks})`);
  process.exit(1);
}

const deploy = readFileSync(DEPLOY, 'utf8');
/* The guard must be a REAL command at the start of a line — NOT commented out (`# node …`) and NOT
 * neutered (`: node …`). This is what makes the check able to FAIL: the earlier version matched the
 * substring anywhere, so disabling the call with a leading `:` still passed (measured). */
const guardMatch = /^\s*node scripts\/audit-index-refs\.mjs\b/m.exec(deploy);
const guardCall = guardMatch ? guardMatch.index : -1;
const indexUpload = deploy.indexOf('put dist/index.html');
test('1.2 the guard is invoked as a real command (not commented or no-op\'d)', guardCall !== -1);
test('1.3 the guard runs BEFORE index.html is uploaded (index.html is LAST)',
  guardCall !== -1 && indexUpload !== -1 && guardCall < indexUpload,
  `guard@${guardCall} upload@${indexUpload}`);
test('1.4 a guard failure aborts the release (the old site stays live)',
  /audit-index-refs\.mjs[\s\S]{0,400}?exit 1/.test(deploy));

/* ── 2. EXECUTE the guard against a SIMULATED PARTIAL UPLOAD ────────────────── */
const dir = mkdtempSync(join(tmpdir(), 'rls-'));
mkdirSync(join(dir, 'dist', 'assets'), { recursive: true });
const newIndex = '<!doctype html><html><head><link rel="stylesheet" href="/assets/index-NEW.css"></head>'
  + '<body><div id="root"></div><script type="module" src="/assets/index-NEW.js"></script></body></html>';
writeFileSync(join(dir, 'dist', 'index.html'), newIndex);
writeFileSync(join(dir, 'dist', 'assets', 'index-NEW.js'), 'console.log("new bundle");\n');
writeFileSync(join(dir, 'dist', 'assets', 'index-NEW.css'), 'body{color:#000}\n');

const jsSize = readFileSync(join(dir, 'dist', 'assets', 'index-NEW.js')).length;
const cssSize = readFileSync(join(dir, 'dist', 'assets', 'index-NEW.css')).length;

const runGuard = (map) => {
  const p = join(dir, `remote-${Math.random().toString(36).slice(2)}.json`);
  writeFileSync(p, JSON.stringify(map));
  return spawnSync('node', [GUARD, join(dir, 'dist'), p], { encoding: 'utf8' });
};

/* STALLED / PARTIAL UPLOAD: the JS is there but the CSS the page links is NOT yet on the server. */
const partial = spawnSync('node', [GUARD, join(dir, 'dist'),
  (() => { const p = join(dir, 'remote-partial.json'); writeFileSync(p, JSON.stringify({ 'assets/index-NEW.js': jsSize })); return p; })()],
  { encoding: 'utf8' });
test('2.1 a PARTIAL upload (a referenced file missing remotely) is REFUSED — the old site stays live',
  partial.status !== 0, `exit=${partial.status}`);
test('2.2 the refusal names the missing file', /index-NEW\.css/.test(partial.stderr || partial.stdout || ''));

/* WRONG SIZE: present but truncated — also refused. */
const wrongSize = runGuard({ 'assets/index-NEW.js': jsSize - 5, 'assets/index-NEW.css': cssSize });
test('2.3 a wrong-size referenced file is REFUSED', wrongSize.status !== 0, `exit=${wrongSize.status}`);

/* COMPLETE: everything present and the right size — the switch-over is allowed. */
const complete = runGuard({ 'assets/index-NEW.js': jsSize, 'assets/index-NEW.css': cssSize });
test('2.4 a COMPLETE upload is allowed (every referenced file present and the right size)',
  complete.status === 0, `exit=${complete.status} ${(complete.stderr || '').slice(0, 200)}`);

/* ── 3. THE AUDIT MUST BE ABLE TO SEE EVERY FILE (the R55 release-blocking faults, 2026-12-14) ──
 * TWO MEASURED FAULTS made `to fix 0` UNREACHABLE, so `index.html` was never replaced and a release
 * could not complete at all:
 *   (a) THIS HOST reports the link-count field as `?` (measured on `.htaccess`); a `\d+`-only pattern
 *       never parsed such a line, so that file was reported missing FOREVER;
 *   (b) THIS HOST's directory listing OCCLUDES dotfiles, so `.htaccess` was never seen in a listing.
 * The audit must therefore accept a non-numeric link count AND probe a file the listing did not show
 * by its EXPLICIT path before calling it missing. */
test('3.1 the audit tolerates a non-numeric link count (`?`) in its size line',
  /LINE\s*=\s*re\.compile\([^\n]*\((?:\?:\\d\+)|\\\?/.test(deploy));
test('3.2 the audit PROBES a file the listing did not show, by explicit path',
  /def probe_size\(/.test(deploy) && /sizes\.get\(p\) is None/.test(deploy));

console.log('');
if (failures === 0) console.log(`DEPLOY_INDEX_SAFETY_GATE: PASS (${checks} check(s))`);
else console.log(`DEPLOY_INDEX_SAFETY_GATE: FAIL (${failures} of ${checks})`);
process.exit(failures === 0 ? 0 : 1);
