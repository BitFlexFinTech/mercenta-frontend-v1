#!/usr/bin/env node
/**
 * §FREIGHT RATE EDITABLE (2026-12-12) — GATE: THE EDITABLE RATE HAS ONE OWNER, REAL LIMITS, AND AN AUDIT LOG.
 *
 * WHY THIS EXISTS. The owner asked (item 3) for **Super-Admin-editable rates, with validation
 * limits and an audit log**. The Freight Rate editor was built for that, and it was shipped with
 * NO GATE AT ALL — so nothing could see the three defects this gate now prevents:
 *
 *   1. THE LIVE CONSOLE'S STEP DISAGREED WITH THE DECLARED VALIDATION. The register declares the
 *      permitted step as 0.01 percent; the surface a Super Admin actually uses
 *      (`src/next/screens/admin/SuperAdminView.tsx`, rendered by `SuperAdminScreen.tsx`) offered
 *      `step="0.5"`, so 15.25% could not be typed at all. The older panel used 0.01 — the two
 *      surfaces disagreed, and only one of them is live.
 *   2. THE RANGE HAD TWO OWNERS AND TWO LIMITS. It was declared in `src/data/demoStore.ts` (a
 *      browser demo module) as 0–1, while `server/dhlApiProxy.ts → updateCommissionConfig`
 *      clamped the SAME declared rate to `0–45` — a number registered nowhere and explained
 *      nowhere, governing a Super Admin's action.
 *   3. NOTHING PROVED THE EDIT WAS REAL. The fail-closed refusals and the audit record could be
 *      deleted and every gate would still pass.
 *
 * THE THREE SECTIONS.
 *   A. EXECUTED (esbuild + node): the REAL demoStore is bundled and RUN, so the behaviour is
 *      MEASURED — a valid change is accepted and writes ONE audit record carrying actor, reason
 *      and before/after; an unknown entry, a missing actor, a missing reason, a non-number, a
 *      value outside 0–100%, and a no-op are EACH refused, each refusal explains itself, and NO
 *      refusal writes anything.
 *   B. DISCOVERED: the limits have ONE owner (the alias-free config both runtimes read), the
 *      server's undocumented 45 is gone, and the LIVE surface's step/min/max and its
 *      required-reason field equal the register's declaration.
 *   C. DISCOVERED: the server's commission route is Super-Admin-only, clamps to the ONE owner,
 *      and writes a canonical audit record.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the owner files, the register or the
 * live surface cannot be read, this exits NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: put `step="0.5"` back into `SuperAdminView.tsx` (this gate must FAIL), or
 * delete a refusal from `updateCarrierMarkup` (the executed probe must FAIL); then restore
 * byte-identical.
 */
import { readFileSync, writeFileSync, mkdtempSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, p));

/** A comment is not a definition — the REPOINTED notes that QUOTE the old 45 are not live. */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

const CONFIG = 'src/config/shippingCommercial.ts';
const STORE = 'src/data/demoStore.ts';
const SERVER = 'server/dhlApiProxy.ts';
const SERVER_ROUTE = 'server.ts';
const LIVE_VIEW = 'src/next/screens/admin/SuperAdminView.tsx';
const LIVE_SCREEN = 'src/next/screens/admin/SuperAdminScreen.tsx';
const OLD_PANEL = 'src/components/admin/SuperAdminPanel.tsx';
const REGISTER = 'numbers-register.json';

console.log('EDITABLE RATES — ONE OWNER, REAL LIMITS, AN AUDIT LOG\n');

/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL STORE IS BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'freight-rate-'));
const probe = `
const store = await import('${join(ROOT, STORE)}');
const cfg = await import('${join(ROOT, CONFIG)}');

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };

const L = cfg.FREIGHT_RATE_LIMITS;
ok(L && L.minFraction === 0 && L.maxFraction === 1, 'the ONE limits owner declares 0..1');
ok(L && L.stepPercent === 0.01, 'the ONE limits owner declares the register step, 0.01');

const id = 'markup-dhl';
const entry = store.demoCarrierMarkup.find((m) => m.id === id);
ok(Boolean(entry), 'the DHL mark-up entry exists');

/* A VALID CHANGE IS ACCEPTED AND WRITES EXACTLY ONE AUDIT RECORD, WITH BEFORE AND AFTER. */
const before = entry.markupValue;
const auditBefore = store.demoAuditLog.length;
const res = store.updateCarrierMarkup({ id, markupValue: 0.1525, actorId: 'probe-super-admin', reason: 'probe reason' });
ok(res.ok === true, 'a valid change is ACCEPTED');
ok(res.error === null, 'an acceptance carries error null');
ok(res.before && res.before.markupValue === before, 'the acceptance reports the BEFORE value');
ok(res.after && res.after.markupValue === 0.1525, 'the acceptance reports the AFTER value');
ok(entry.markupValue === 0.1525, 'the store actually changed');
ok(store.demoAuditLog.length === auditBefore + 1, 'exactly ONE audit record was appended');
const rec = store.demoAuditLog[store.demoAuditLog.length - 1];
ok(rec.action === 'carrier_markup_changed', 'the audit action is carrier_markup_changed');
ok(rec.entityType === 'carrier_markup', 'the audit entityType is carrier_markup');
ok(rec.entityId === id, 'the audit names the entry');
ok(rec.actorId === 'probe-super-admin', 'the audit names the ACTOR (who)');
ok(typeof rec.createdAt === 'string' && rec.createdAt.length > 0, 'the audit carries WHEN');
ok(rec.reason === 'probe reason', 'the audit carries the REASON');
ok(rec.metadata && rec.metadata.beforePercent === Math.round(before * 10000) / 100,
   'the audit carries the OLD value in percent');
ok(rec.metadata && rec.metadata.afterPercent === 15.25, 'the audit carries the NEW value in percent');
const trail = store.carrierMarkupAuditTrail();
ok(trail.length > 0 && trail[0].id === rec.id, 'the trail reads the record back, newest first');

/* THE DECLARED STEP IS A PERMITTED CHANGE. */
ok(store.updateCarrierMarkup({ id, markupValue: 0.1526, actorId: 'a', reason: 'step probe' }).ok === true,
   'a 0.01-percent step is ACCEPTED (the declared step)');

/* REFUSALS — EACH EXPLAINS ITSELF AND WRITES NOTHING. */
const countBefore = store.demoAuditLog.length;
const refusals = [
  ['an unknown entry', { id: 'markup-nope', markupValue: 0.1, actorId: 'a', reason: 'r' }],
  ['a missing actor', { id, markupValue: 0.2, actorId: '', reason: 'r' }],
  ['a missing reason', { id, markupValue: 0.2, actorId: 'a', reason: '   ' }],
  ['a non-number value', { id, markupValue: Number.NaN, actorId: 'a', reason: 'r' }],
  ['a value below the range', { id, markupValue: -0.01, actorId: 'a', reason: 'r' }],
  ['a value above the range', { id, markupValue: 1.01, actorId: 'a', reason: 'r' }],
  ['a no-op change', { id, markupValue: 0.1526, actorId: 'a', reason: 'r' }],
];
for (const [what, input] of refusals) {
  const r = store.updateCarrierMarkup(input);
  ok(r.ok === false, 'REFUSED: ' + what);
  ok(typeof r.error === 'string' && r.error.length > 0, 'the refusal explains itself: ' + what);
  ok(r.auditId === null && r.before === null && r.after === null, 'the refusal carries every field: ' + what);
}
ok(store.demoAuditLog.length === countBefore, 'NO refusal wrote an audit record');

/* THE DECLARED BOUNDARIES. */
ok(store.updateCarrierMarkup({ id, markupValue: 1, actorId: 'a', reason: 'boundary' }).ok === true,
   'exactly 100 percent is ACCEPTED (the declared maximum)');
ok(store.updateCarrierMarkup({ id, markupValue: 1.0001, actorId: 'a', reason: 'boundary' }).ok === false,
   'just above 100 percent is REFUSED');
ok(store.updateCarrierMarkup({ id, markupValue: 0, actorId: 'a', reason: 'boundary' }).ok === true,
   'exactly 0 percent is ACCEPTED (the declared minimum)');

console.log('    executed probe: ' + (fails === 0 ? 'all assertions held' : fails + ' FAILED'));
process.exit(fails === 0 ? 0 : 1);
`;

writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');
writeFileSync(join(probeDir, 'noop.mjs'), 'export {};\n', 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--alias:dotenv/config=' + join(probeDir, 'noop.mjs'),
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the freight-rate probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: refusals, boundaries and the audit record');
  else fail('the executed freight-rate probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. THE LIMITS HAVE ONE OWNER, AND THE LIVE SURFACE OBEYS THEM ---------- */
console.log('B. ONE OWNER FOR THE RANGE, AND THE LIVE SURFACE OBEYS THE DECLARED VALIDATION');
const REQUIRED_FILES = [CONFIG, STORE, SERVER, SERVER_ROUTE, LIVE_VIEW, LIVE_SCREEN, OLD_PANEL, REGISTER];
const missing = REQUIRED_FILES.filter((f) => !exists(f));
if (missing.length) {
  fail('a file this gate must read is ABSENT — a check that finds nothing is a FAILURE: ' + missing.join(', '));
} else {
  const cfg = stripComments(read(CONFIG));
  const store = stripComments(read(STORE));
  const server = stripComments(read(SERVER));
  const live = read(LIVE_VIEW);
  const screen = read(LIVE_SCREEN);
  const oldPanel = read(OLD_PANEL);

  const pairs = [
    ['the ONE owner exports FREIGHT_RATE_LIMITS', /export const FREIGHT_RATE_LIMITS\s*=/.test(cfg)],
    ['the ONE owner declares the range 0..1', /minFraction:\s*0\b/.test(cfg) && /maxFraction:\s*1\b/.test(cfg)],
    ['the ONE owner declares the register step 0.01', /stepPercent:\s*0\.01\b/.test(cfg)],
    ['the demo store reads the ONE owner (no second declaration)', /FREIGHT_RATE_LIMITS/.test(store) && !/CARRIER_MARKUP_LIMITS/.test(store)],
    ['the server reads the ONE owner', /FREIGHT_RATE_MAX_PCT/.test(server) && /FREIGHT_RATE_MIN_PCT/.test(server)],
    ['the server\'s undocumented 45 ceiling is GONE', !/Math\.min\(\s*45\s*,/.test(server)],
    ['the LIVE console surface is rendered by the live screen', /SuperAdminView/.test(screen)],
    ['the LIVE surface offers the DECLARED step (0.01), not 0.5', /step="0\.01"/.test(live) && !/step="0\.5"/.test(live)],
    ['the LIVE surface bounds the input to the declared range', /min="0"/.test(live) && /max="100"/.test(live)],
    ['the LIVE surface REQUIRES a reason', /markup-reason-screen/.test(live) && /Reason for this change \(required/.test(live)],
    ['the LIVE surface writes through the ONE writer', /onUpdateCarrierMarkup\(/.test(live)],
    ['the LIVE surface is Super-Admin only (canMutate)', /canMutate/.test(live)],
    ['the older panel offers the SAME declared step (the two surfaces agree)', /step="0\.01"/.test(oldPanel)],
  ];
  for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }

  /* THE REGISTER'S DECLARATION IS WHAT THE CODE MUST MATCH. */
  const register = JSON.parse(read(REGISTER));
  const entry = (register.entries || []).find((e) => e.id === 'shipping.freightRatePct');
  if (!entry) {
    fail('the register does not declare shipping.freightRatePct — a check that finds nothing is a FAILURE');
  } else {
    const validation = String((entry.editable || {}).validation || '');
    if ((entry.editable || {}).by === 'super_admin') pass('the register declares the Freight Rate editable by a Super Admin');
    else fail('the register does not declare the Freight Rate super_admin-editable (by: ' + (entry.editable || {}).by + ')');
    if (/0-100 percent/.test(validation)) pass('the register declares the range 0-100 percent');
    else fail('the register\'s declared range is not 0-100 percent: ' + validation.slice(0, 80));
    if (/step 0\.01/.test(validation)) pass('the register declares the step 0.01 the live surface now offers');
    else fail('the register\'s declared step is not 0.01: ' + validation.slice(0, 80));
    if (/audited/i.test(validation) && /reason/i.test(validation)) pass('the register requires an audit record and a reason');
    else fail('the register does not require an audit record and a reason');
  }
}
console.log('');

/* ---------- C. THE SERVER'S COMMISSION PATH IS SUPER-ADMIN-ONLY, CLAMPED, AND AUDITED ---------- */
console.log('C. THE SERVER COMMISSION PATH: SUPER-ADMIN ONLY, CLAMPED TO THE ONE OWNER, AUDITED');
if (!exists(SERVER_ROUTE)) {
  fail('server.ts is ABSENT — a check that finds nothing is a FAILURE');
} else {
  const route = stripComments(read(SERVER_ROUTE));
  const routeBlock = route.slice(route.indexOf("'/api/dhl/commission'"));
  const serverPairs = [
    ['the commission route exists and requires auth + admin', /app\.(get|post)\('\/api\/dhl\/commission'[\s\S]{0,80}requireAuth, requireAdmin/.test(route)],
    ['it REFUSES a non-Super-Admin (403)', /tier !== 'super_admin'/.test(routeBlock) && /SUPER_ADMIN_REQUIRED/.test(routeBlock)],
    ['it writes through the ONE server writer', /updateCommissionConfig\(/.test(routeBlock)],
    ['it appends a canonical audit record', /appendAudit\(\{/.test(routeBlock) && /DHL_COMMISSION_UPDATED/.test(routeBlock)],
    ['the audit record names the actor and a reason', /actorId:/.test(routeBlock) && /reason:/.test(routeBlock)],
  ];
  for (const [what, okv] of serverPairs) { if (okv) pass(what); else fail(what); }

  const proxy = stripComments(read(SERVER));
  if (/flatFeeGbp\s*=\s*Math\.max\(0,\s*Math\.min\(500,/.test(proxy)) {
    pass('the flat fee is clamped 0-500, the register\'s declared clamp');
  } else {
    fail('the flat fee clamp is not the register\'s declared 0-500');
  }
}
console.log('');

console.log('EDITABLE_RATES: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
if (failures > 0) process.exit(1);
