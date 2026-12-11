#!/usr/bin/env node
/**
 * §CORRECTION (2026-12-12) — GATE: THE PUBLIC FOOTER BADGES HAVE ONE OWNER.
 *
 * WHY. The owner's instruction was to IGNORE the earlier idea of retiring the carrier partner
 * badge, and instead: "Make one shared list owned in one place, used by both the server seed
 * and the browser fallback, with a matching date stamp. Keep the carrier partner badge as an
 * item, and report what state it is in (disabled or enabled) without changing it."
 *
 * THE DRIFT THIS CLOSES (measured before the fix): `server/footerBadgesSeed.ts` seeded EIGHT
 * rows and stamped them `now`; `src/lib/api/platformClient.ts → DEFAULT_PUBLIC_FOOTER_BADGES`
 * held SEVEN — `badge-dhl-express` was MISSING — and stamped a fixed '2026-11-29T00:00:00Z'.
 * So whenever the badge API was unavailable the public footer rendered a DIFFERENT badge set
 * from the one the server seeds.
 *
 * WHAT IT PROVES.
 *   1. The owner exists and holds the list and the ONE date stamp.
 *   2. Neither runtime declares its own list or its own date literal any more.
 *   3. EXECUTED (esbuild + node): the owner, the server seed and the browser fallback resolve
 *      the SAME ids, the same enabled flags and the same date stamp.
 *   4. The carrier partner badge is PRESENT as an item and its state is REPORTED (not changed).
 *   5. A check that finds nothing is a FAILURE.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

console.log('PUBLIC FOOTER BADGES — one owner, one date stamp (measured)\n');

/* ---------- 1. THE OWNER ---------- */
console.log('1. THE ONE OWNER EXISTS AND HOLDS THE LIST');
const ownerPath = 'src/config/footerBadges.ts';
const owner = read(ownerPath);
if (!/export const PUBLIC_FOOTER_BADGES/.test(owner)) fail(ownerPath + ' must export PUBLIC_FOOTER_BADGES');
else pass(ownerPath + ' exports PUBLIC_FOOTER_BADGES');
if (!/export const FOOTER_BADGES_UPDATED_AT\s*=/.test(owner)) fail(ownerPath + ' must own the date stamp FOOTER_BADGES_UPDATED_AT');
else pass(ownerPath + ' owns the ONE date stamp');
/* The owner must be readable by the plain-node server: NO `@/` alias in its imports (the
   `shippingCommercial.ts` rule). A RELATIVE, extension-bearing import is allowed — the badge
   text derives the company number and VAT number from `./company.ts` instead of retyping them. */
if (/from\s+['"]@\//.test(owner)) fail(ownerPath + ' must not use the @/ alias — the plain-node server reads it');
else pass(ownerPath + ' carries no @/ alias import, so both runtimes can read it');
console.log('');

/* ---------- 2. NO SECOND LIST, NO SECOND STAMP ---------- */
console.log('2. NEITHER RUNTIME KEEPS ITS OWN COPY');
const serverSeed = read('server/footerBadgesSeed.ts');
const client = read('src/lib/api/platformClient.ts');
for (const [name, src] of [['server/footerBadgesSeed.ts', serverSeed], ['src/lib/api/platformClient.ts', client]]) {
  const rows = (src.match(/id:\s*'badge-/g) || []).length;
  if (rows > 0) fail(name + ' still declares ' + rows + ' badge row(s) of its own — the copy has returned');
  else pass(name + ' declares no badge rows of its own');
  if (/['"]2026-11-29T00:00:00Z['"]/.test(src)) fail(name + ' still hardcodes the badge date literal instead of using the owner');
  else pass(name + ' carries no badge date literal');
  if (!/footerBadges/.test(src)) fail(name + ' does not read the owner module at all');
  else pass(name + ' reads the owner module');
}
console.log('');
/* ---------- 3. THE RUNTIMES, EXECUTED ---------- */
console.log('3. THE RUNTIMES RESOLVE THE SAME SET (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'footer-badges-'));
const probe = `
import { PUBLIC_FOOTER_BADGES, FOOTER_BADGES_UPDATED_AT } from '${ROOT}/src/config/footerBadges.ts';
import { createInitialFooterBadges as serverSeed } from '${ROOT}/server/footerBadgesSeed.ts';
import { DEFAULT_PUBLIC_FOOTER_BADGES } from '${ROOT}/src/lib/api/platformClient.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const ids = (list) => list.map((b) => b.id).sort().join(',');
const shape = (list) => JSON.stringify(list.map((b) => [b.id, b.enabled, b.sortOrder, b.updatedAt]).sort());

ok(PUBLIC_FOOTER_BADGES.length > 0, 'the owner list is not empty');
ok(ids(serverSeed()) === ids(PUBLIC_FOOTER_BADGES), 'the SERVER seed resolves the same ids as the owner');
ok(ids(DEFAULT_PUBLIC_FOOTER_BADGES) === ids(PUBLIC_FOOTER_BADGES), 'the BROWSER fallback resolves the same ids as the owner (it was missing one)');
ok(shape(serverSeed()) === shape(PUBLIC_FOOTER_BADGES), 'the SERVER seed matches the owner on enabled/sortOrder/updatedAt');
ok(shape(DEFAULT_PUBLIC_FOOTER_BADGES) === shape(PUBLIC_FOOTER_BADGES), 'the BROWSER fallback matches the owner on enabled/sortOrder/updatedAt');
ok(serverSeed().every((b) => b.updatedAt === FOOTER_BADGES_UPDATED_AT), 'every server row uses the ONE date stamp');
ok(DEFAULT_PUBLIC_FOOTER_BADGES.every((b) => b.updatedAt === FOOTER_BADGES_UPDATED_AT), 'every browser row uses the ONE date stamp');
ok(new Set(PUBLIC_FOOTER_BADGES.map((b) => b.id)).size === PUBLIC_FOOTER_BADGES.length, 'no duplicate badge id');

if (fails === 0) console.log('    the owner, the server seed and the browser fallback resolved identically (' + PUBLIC_FOOTER_BADGES.length + ' badges)');
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], { cwd: ROOT, encoding: 'utf8' });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe confirms one set across both runtimes');
  else fail('the executed probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- 4. THE CARRIER PARTNER BADGE: PRESENT, STATE REPORTED ---------- */
console.log('4. THE CARRIER PARTNER BADGE IS KEPT, AND ITS STATE IS REPORTED (not changed)');
const carrier = (owner.match(/\{[^}]*id: 'badge-dhl-express'[^}]*\}/s) || [])[0] || '';
if (!carrier) {
  fail("the carrier partner badge 'badge-dhl-express' is MISSING from the owner — the owner said keep it as an item");
} else {
  const enabled = /enabled:\s*true/.test(carrier);
  console.log('    CARRIER PARTNER BADGE STATE: ' + (enabled ? 'ENABLED' : 'DISABLED') + ' (reported, not changed by this gate)');
  pass('the carrier partner badge is present as an item (its state is reported above)');
}
/* A check that finds nothing is a FAILURE. */
const ownerRows = (owner.match(/id:\s*'badge-/g) || []).length;
if (ownerRows === 0) fail('the owner yielded NO badge rows — a check that finds nothing is a FAILURE, not a pass');
else pass(ownerRows + ' badge row(s) live in the ONE owner');
console.log('');

console.log('FOOTER_BADGES_SSOT: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
