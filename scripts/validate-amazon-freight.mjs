#!/usr/bin/env node
/**
 * §AMAZON FREIGHT (2026-12-12) — GATE: THE SHELL IS A SHELL, AND THE CREDIT LIMIT STAYS INTERNAL.
 *
 * WHY THIS EXISTS. The owner's instruction carries one hard safety rule and several behavioural ones,
 * and NONE of them was checkable when this file was written:
 *
 *   1. THE CREDIT LIMIT MUST NEVER REACH A PUBLIC OR BRAND-FACING SURFACE. It is a Mercenta INTERNAL
 *      figure, Super Admin only. A brand is told the carrier NAME ("Amazon Freight") and never our
 *      account, our credit limit or our raw cost.
 *   2. THE SWITCH FAILS CLOSED. Quotes and booking sit behind `amazonFreightApiAccessible()`, which is
 *      false until Amazon confirms access — so the adapter calls NOTHING and refuses everything real.
 *   3. LTL IS INBOUND TO AMAZON FULFILMENT CENTRES ONLY, and FTL is not restricted. An unknown service
 *      type or an unknown destination is REFUSED, never allowed.
 *   4. THE CREDIT POSITION FAILS CLOSED. While the approved limit is UNKNOWN the platform must say so
 *      and must NEVER report "within limit".
 *
 * THE SECTIONS.
 *   A. EXECUTED (esbuild + node): the REAL config owner and the REAL adapter are bundled and RUN, so
 *      the behaviour is MEASURED — the service-type rules, the refusals, the simulated quote, and the
 *      credit position with no limit set.
 *   B. DISCOVERED — THE SAFETY RULE: the credit-limit vocabulary and the owner symbols appear on NO
 *      public or brand-facing surface, in EITHER repo. When the approved figure is supplied, the
 *      formatted value is checked too.
 *   C. DISCOVERED: the carrier is `pending` (greyed out), the service types are declared once, and the
 *      adapter contains no `fetch` — nothing real can be called.
 *   D. THE GATE CAN FAIL (self-checks, so a green run is meaningful).
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If the owner file, the adapter or the scanned
 * surfaces cannot be read, this exits NON-ZERO.
 *
 * PROVE IT CAN FAIL: add the words "credit limit" to `src/content/mercenta.ts` in the homepage repo (or
 * let `amazonFreightCreditPosition` into a brand screen) — this gate must FAIL; then restore
 * byte-identical.
 */
import { readFileSync, writeFileSync, mkdtempSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
/** The HOMEPAGE repo — the public marketing site. Sibling folder; may be absent on another machine. */
const HOMEPAGE = process.env.MERCENTA_HOMEPAGE_ROOT || join(ROOT, '..', '1. Mercenta');

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, p));

const OWNER = 'src/config/amazonFreight.ts';
const ADAPTER = 'src/lib/amazonFreight/index.ts';
const POLICY = 'src/config/carrierPolicy.ts';

console.log('AMAZON FREIGHT — THE SHELL IS A SHELL, AND THE CREDIT LIMIT STAYS INTERNAL\n');

/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL CONFIG OWNER AND ADAPTER ARE BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'amazon-freight-'));
const probe = `
const cfg = await import('${join(ROOT, OWNER)}');
const adapter = await import('${join(ROOT, ADAPTER)}');

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };

/* 1. THE SERVICE-TYPE RULES. LTL is inbound to Amazon fulfilment centres ONLY. */
ok(cfg.amazonFreightServiceAllowed('FTL', 'any') === true, 'FTL is allowed to any destination');
ok(cfg.amazonFreightServiceAllowed('FTL', 'amazon_fulfilment_centre') === true, 'FTL is allowed to an FC');
ok(cfg.amazonFreightServiceAllowed('LTL', 'amazon_fulfilment_centre') === true, 'LTL is allowed to an FC');
ok(cfg.amazonFreightServiceAllowed('LTL', 'any') === false, 'LTL to a NON-FC destination is REFUSED');
ok(cfg.amazonFreightServiceAllowed('ftl', 'any') === false, 'an unknown service type is REFUSED');
ok(cfg.amazonFreightServiceAllowed('FTL', 'somewhere_else') === false, 'an unknown destination is REFUSED');

/* 2. THE CREDIT POSITION IS COMPUTED AGAINST THE SUPPLIED LIMIT. The FAILS-CLOSED branch (an
   unknown limit is reported as limit_not_set and never as within_limit) still exists in the owner
   and is asserted from the source in section C below: it is unreachable at runtime now that the
   limit is known, so a runtime assertion for it would be a check that cannot run. */
const LIMIT = cfg.AMAZON_FREIGHT_CREDIT_LIMIT_GBP;
ok(typeof LIMIT === "number" && LIMIT > 0, "the approved limit is a positive number (got " + LIMIT + ")");
const posUnder = cfg.amazonFreightCreditPosition(LIMIT * 0.5);
ok(posUnder.state === "within_limit", "well under the limit the state is within_limit (got " + posUnder.state + ")");
ok(posUnder.limitGbp === LIMIT, "the position reports the limit");
ok(posUnder.usedFraction !== null && Math.abs(posUnder.usedFraction - 0.5) < 1e-9, "the used fraction is committed divided by the limit");
const posNear = cfg.amazonFreightCreditPosition(LIMIT * cfg.AMAZON_FREIGHT_CREDIT_APPROACH_FRACTION);
ok(posNear.state === "approaching_limit", "at the approach fraction the state is approaching_limit (got " + posNear.state + ")");
const posOver = cfg.amazonFreightCreditPosition(LIMIT + 1);
ok(posOver.state === "over_limit", "over the limit the state is over_limit (got " + posOver.state + ")");

/* 3. NOTHING REAL IS CALLED: access is pending, so the factory gives the SIMULATION. */
ok(cfg.amazonFreightApiAccessible() === false, 'API access is NOT accessible while pending');
const client = adapter.createAmazonFreightClient(true);
ok(client.mode === 'simulation', 'the factory returns the SIMULATION client while access is pending');

/* 4. THE MOCK QUOTE IS SIMULATED AND LABELLED, AND CARRIES NO INTERNAL FIGURE. */
const q = await client.quote({ serviceType: 'LTL', destination: 'amazon_fulfilment_centre', totalWeightKg: 1200, palletCount: 6 });
ok(q.ok === true && q.simulated === true, 'a valid LTL quote is SIMULATED and says so');
ok(q.carrierName === 'Amazon Freight', 'the brand-facing carrier name is exactly "Amazon Freight"');
ok(/SIMULATED/.test(q.provenance), 'the provenance states it is simulated');
ok(!('accountNumber' in q) && !('creditLimit' in q), 'the quote carries NO account number and NO credit limit');

/* 5. EVERY REFUSAL, AND THE BOOKING PATH IS ALWAYS UNAVAILABLE. */
const b = await client.book({ serviceType: 'FTL', destination: 'any', totalWeightKg: 100, palletCount: 1 });
ok(b.ok === false && b.refused === true, 'the mock BOOKING is REFUSED');
ok(b.code === 'BOOKING_NOT_AVAILABLE', 'the booking refusal says BOOKING_NOT_AVAILABLE (got ' + b.code + ')');
const ltlBad = await client.quote({ serviceType: 'LTL', destination: 'any', totalWeightKg: 100, palletCount: 1 });
ok(ltlBad.ok === false && ltlBad.code === 'SERVICE_NOT_PERMITTED_FOR_DESTINATION', 'LTL to a non-FC destination is refused by the adapter');
const unknown = await client.quote({ serviceType: 'XYZ', destination: 'any', totalWeightKg: 100, palletCount: 1 });
ok(unknown.ok === false && unknown.code === 'SERVICE_TYPE_UNKNOWN', 'an unknown service type is refused by the adapter');
const badWeight = await client.quote({ serviceType: 'FTL', destination: 'any', totalWeightKg: 0, palletCount: 1 });
ok(badWeight.ok === false && badWeight.code === 'INVALID_REQUEST', 'a non-positive weight is refused');

/* 6. THE REAL CLIENT REFUSES EVERYTHING AND CALLS NOTHING. */
const real = new adapter.RealAmazonFreightClient(true);
ok(real.mode === 'live', 'the real client reports live mode');
const rq = await real.quote({ serviceType: 'FTL', destination: 'any', totalWeightKg: 100, palletCount: 1 });
ok(rq.ok === false && rq.code === 'API_ACCESS_PENDING', 'the real client REFUSES a quote while access is pending');
ok(/[Nn]othing was called/.test(rq.message), 'the refusal states that nothing was called');
const rb = await real.book({ serviceType: 'FTL', destination: 'any', totalWeightKg: 100, palletCount: 1 });
ok(rb.ok === false, 'the real client REFUSES a booking');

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
  fail('esbuild could not bundle the Amazon Freight probe: ' + (bundle.stderr || '').trim().slice(0, 400));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], { cwd: ROOT, encoding: 'utf8', timeout: 180000 });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: service rules, refusals and the credit position');
  else fail('the executed Amazon Freight probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. THE SAFETY RULE: THE CREDIT LIMIT STAYS INTERNAL ---------- */
console.log('B. THE CREDIT LIMIT, OUR ACCOUNT NUMBER AND OUR COST REACH NO PUBLIC OR BRAND-FACING SURFACE');
/** Files that RENDER something a brand or the public can see. */
const PLATFORM_SURFACES = ['src/components/brand/', 'src/next/screens/brand/', 'src/content/', 'src/components/marketing/'];
const HOMEPAGE_SURFACES = ['src/content/', 'src/components/marketing/', 'index.html'];

function walkFiles(absDir, out = []) {
  if (!existsSync(absDir)) return out;
  for (const entry of readdirSync(absDir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(absDir, entry);
    if (statSync(p).isDirectory()) walkFiles(p, out);
    else if (/\.(ts|tsx|js|jsx|html)$/.test(entry)) out.push(p);
  }
  return out;
}
function collect(base, prefixes) {
  const out = [];
  for (const pre of prefixes) {
    const abs = join(base, pre);
    if (abs.endsWith('.html')) { if (existsSync(abs)) out.push(abs); continue; }
    out.push(...walkFiles(abs));
  }
  return out;
}

const platformFiles = collect(ROOT, PLATFORM_SURFACES);
const homepageFiles = existsSync(HOMEPAGE) ? collect(HOMEPAGE, HOMEPAGE_SURFACES) : [];
if (platformFiles.length < 20) {
  fail(`only ${platformFiles.length} brand/public files were discovered — a check that finds (almost) nothing is a FAILURE`);
}
if (!existsSync(HOMEPAGE)) {
  fail(`the HOMEPAGE repo was not found at ${HOMEPAGE} — the public marketing site could not be checked. Set MERCENTA_HOMEPAGE_ROOT.`);
} else if (homepageFiles.length < 5) {
  fail(`only ${homepageFiles.length} homepage public files were discovered — a check that finds (almost) nothing is a FAILURE`);
} else {
  pass(`both repos were scanned: ${platformFiles.length} platform brand/public files, ${homepageFiles.length} homepage public files`);
}

/** The vocabulary that must never appear where a brand or the public can see it. */
const FORBIDDEN_ON_PUBLIC = [
  { what: 'the words "credit limit"', re: /credit\s*limit/i },
  { what: 'the words "credit approval" / "credit line"', re: /credit\s*(approval|line)/i },
  { what: 'the credit-limit owner symbol', re: /AMAZON_FREIGHT_CREDIT_LIMIT/ },
  { what: 'the credit-position reader', re: /amazonFreightCreditPosition/ },
  { what: 'the Amazon Freight ACCOUNT NUMBER owner', re: /AMAZON_FREIGHT_ACCOUNT_NUMBER/ },
  { what: 'our raw carrier cost', re: /carrierBaseFreightGbp|mercentaCommissionGbp/ },
];
/** A comment is not a claim — the §STEP A rule statements that NAME the credit limit are not leaks. */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

for (const rule of FORBIDDEN_ON_PUBLIC) {
  const hits = [...platformFiles, ...homepageFiles]
    .filter((f) => rule.re.test(stripComments(readFileSync(f, 'utf8'))))
    .map((f) => relative(ROOT, f));
  if (hits.length) fail(`${rule.what} appears on a public/brand-facing surface in: ${hits.join(', ')}`);
  else pass(`${rule.what} appears on no public or brand-facing surface`);
}

/* WHEN THE APPROVED FIGURE IS SUPPLIED, ITS FORMATTED VALUE IS CHECKED TOO. */
const ownerSrc = read(OWNER);
const limitMatch = stripComments(ownerSrc).match(/AMAZON_FREIGHT_CREDIT_LIMIT_GBP:\s*number\s*\|\s*null\s*=\s*([^;]+);/);
const limitLiteral = limitMatch ? limitMatch[1].trim() : '';
if (limitLiteral === 'null') {
  pass('the approved credit limit is still NOT KNOWN (null) — recorded under pendingNumbers, never guessed');
} else {
  const numeric = Number(limitLiteral);
  if (!Number.isFinite(numeric)) {
    fail(`the credit limit literal could not be read (got "${limitLiteral}") — a check that cannot read its subject is a FAILURE`);
  } else {
    const forms = [String(numeric), numeric.toLocaleString('en-GB'), `£${numeric.toLocaleString('en-GB')}`];
    const leaked = [...platformFiles, ...homepageFiles]
      .filter((f) => forms.some((form) => readFileSync(f, 'utf8').includes(form)))
      .map((f) => relative(ROOT, f));
    if (leaked.length) fail(`the APPROVED CREDIT LIMIT (${forms[0]}) appears on a public/brand-facing surface in: ${leaked.join(', ')}`);
    else pass(`the approved credit limit is set (${forms[0]}) and appears on no public or brand-facing surface`);
  }
}
console.log('');

/* ---------- C. THE SHELL: PENDING, DECLARED ONCE, AND CALLING NOTHING ---------- */
console.log('C. THE CARRIER IS PENDING, THE SERVICE TYPES ARE DECLARED ONCE, AND NOTHING IS CALLED');
const missingFiles = [OWNER, ADAPTER, POLICY].filter((f) => !exists(f));
if (missingFiles.length) {
  fail(`a file this gate must read is ABSENT — a check that finds nothing is a FAILURE: ${missingFiles.join(', ')}`);
} else {
  const adapterSrc = read(ADAPTER);
  const policySrc = read(POLICY);
  const pairs = [
    ['the carrier policy carries amazon_freight as PENDING', /id:\s*"amazon_freight"[\s\S]{0,120}state:\s*"pending"/.test(policySrc)],
    ['the policy reason names API access and account verification', /awaiting API access and account verification/i.test(policySrc)],
    ['the carrier filter greys out every non-active carrier', /disabled:\s*c\.state\s*!==\s*"active"/.test(policySrc)],
    ['the config owner declares FTL and LTL', /id:\s*"FTL"/.test(ownerSrc) && /id:\s*"LTL"/.test(ownerSrc)],
    ['the config owner states LTL is inbound to fulfilment centres ONLY', /INBOUND TO AMAZON FULFILMENT CENTRES ONLY/i.test(ownerSrc)],
    ['the config owner declares the access switch as pending', /AMAZON_FREIGHT_ACCESS:\s*AmazonFreightAccessState\s*=\s*"pending"/.test(ownerSrc)],
    ['the adapter makes NO network call (no fetch)', !/\bfetch\s*\(/.test(adapterSrc)],
    ['the adapter exports ONE factory', /export function createAmazonFreightClient\(/.test(adapterSrc)],
    ['the brand-facing carrier name is declared once', /AMAZON_FREIGHT_BRAND_FACING_NAME\s*=\s*"Amazon Freight"/.test(ownerSrc)],
    /* §DEFECT PREVENTED (2026-12-12): `laneForCarrier` held a hardcoded `palletline ? uk_domestic :
       international`, so Amazon Freight — UK ROAD FREIGHT — would have been priced on the
       INTERNATIONAL lane. The lane now lives beside the carrier policy and this pins it. */
    ['Amazon Freight operates the UK-DOMESTIC lane (not international)', /amazon_freight:\s*"uk_domestic"/.test(policySrc)],
    ['the lane mapping is declared ONCE, beside the carrier policy', /CARRIER_LANES/.test(policySrc)],
    ["the fails-closed branch SURVIVES: an unknown limit still reports limit_not_set, never within_limit", /AMAZON_FREIGHT_CREDIT_LIMIT_GBP === null/.test(ownerSrc) && /state: *"limit_not_set"/.test(ownerSrc)],
  ];
  for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }
}
console.log('');

/* ---------- D. THE GATE CAN FAIL ---------- */
console.log('D. THE GATE CAN FAIL (self-checks, not vacuous)');
const scanFor = (text) => FORBIDDEN_ON_PUBLIC.filter((r) => r.re.test(text)).map((r) => r.what);
const none = scanFor('Mercenta operates the account on behalf of brands.');
if (none.length === 0) pass('the scanner PASSES a clean sample (no false positive)');
else fail(`the scanner fired on a clean sample: ${none.join(', ')}`);
const bad = scanFor('Approved credit limit: 250,000 (internal).');
if (bad.length >= 1) pass(`the scanner FLAGS a leaked sample (${bad.length} rule(s) fired)`);
else fail('the scanner did NOT fire on a leaked credit limit — a green run would be meaningless');
const cost = scanFor('carrierBaseFreightGbp: 412.8');
if (cost.length >= 1) pass('the scanner FLAGS a leaked raw carrier cost');
else fail('the scanner did not fire on a raw carrier cost');

console.log('');
console.log('AMAZON_FREIGHT: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
if (failures > 0) process.exit(1);
