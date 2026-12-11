#!/usr/bin/env node
/**
 * §P7 (2026-12-11) — GATE: the duty is LOOKED UP and never invented.
 *
 * WHY THIS EXISTS. Before P7 the import duty was a flat 4.5% with no HS code and
 * no source (`IMPORT_DUTY_RATE_PCT_PLACEHOLDER`) — an invention presented as a
 * calculation. This gate makes that class of defect impossible to reintroduce
 * quietly, and it proves the replacement by EXECUTING it, not by reading it.
 *
 * WHAT IT PROVES.
 *   A. THE OWNER: the measured UK Global Tariff table exists, is cited to HMRC's
 *      own API, is dated, and covers all ten Mercenta approved categories.
 *   B. THE ABSENCE GUARD: the invented 4.5% and its 0.045 multiplier are GONE from
 *      every code file (comments excluded, because the required REPOINTED comment
 *      quotes them by design).
 *   C. THE WIRING: the server and the brand wizard both compose the duty through
 *      the ONE engine — neither does its own duty arithmetic.
 *   D. THE RUNTIME, EXECUTED (esbuild + node): a classified code yields the
 *      publisher's rate with its basis and source; a blank code, a heading-only
 *      code and an unknown code each yield `unclassified` WITH a reason and a
 *      required action and NEVER a rate; a measured preference is applied and an
 *      UNMEASURED preference is refused; postponed VAT is a real cost with zero
 *      cash at the border; a landed cost with an unclassified duty states no total
 *      and says what is missing; and every figure carries a basis and a source.
 *   E. THE READER: the publisher's duty expression is parsed correctly and a real
 *      captured payload yields the right rate — with a stubbed fetch, so the gate
 *      proves the extraction without depending on the network.
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(p, 'utf8');
/** A comment is not a definition (see validate-single-source-of-truth.mjs §P7). */
const stripComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.git') continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

console.log('DUTY ENGINE (UK Global Tariff, looked up never invented) — measured\n');

const ownerPath = join(ROOT, 'src/config/ukGlobalTariff.ts');
let owner = '';
try { owner = read(ownerPath); } catch { /* reported below */ }

/* ---------- A. THE OWNER ---------- */
console.log('A. THE OWNER OF THE DUTY RATE');
if (!owner) {
  fail('src/config/ukGlobalTariff.ts does not exist — the duty rate has no owner');
} else {
  pass('the owner module exists');
  if (!/UK_GLOBAL_TARIFF_PUBLISHER\s*=/.test(owner) || !/HMRC/.test(owner)) {
    fail('the owner must NAME the publisher (HMRC)');
  } else pass('the publisher is named');
  if (!/trade-tariff\.service\.gov\.uk/.test(owner)) fail('the owner must cite the publisher\u2019s own API host');
  else pass('the publisher\u2019s API host is cited');
  if (!/UK_GLOBAL_TARIFF_RETRIEVED_ON\s*=\s*'\d{4}-\d{2}-\d{2}'/.test(owner)) {
    fail('the owner must record the date the figures were READ (a duty rate is a moving fact)');
  } else pass('the retrieval date is recorded');
  const rows = owner.match(/commodityCode:\s*'\d{8,10}'/g) ?? [];
  if (rows.length < 10) fail('expected at least 10 measured rows (one per approved category), found ' + rows.length);
  else pass(rows.length + ' measured commodity rows are pinned');
  const cats = ['Health & Personal Care', 'Home', 'Baby', 'Office Products', 'Kitchen',
    'Consumer Electronics', 'Automotive', 'Grocery', 'Apparel', 'Personal Computer'];
  const missing = cats.filter((c) => !owner.includes("'" + c + "'"));
  if (missing.length) fail('no measured row for approved categor(y/ies): ' + missing.join(', '));
  else pass('all ten approved categories have a measured row');
}
console.log('');

/* ---------- B. THE ABSENCE GUARD ---------- */
console.log('B. THE INVENTED DUTY IS GONE (absence guard)');
/* THE SHIPPING SCOPE, exactly as validate-single-source-of-truth.mjs declares it.
   The 0.045 check is scoped to it deliberately: 0.045 is an ordinary number
   elsewhere in the platform (measured: an image padding fraction in the talent
   asset generator), so an unscoped match would be a false positive that teaches
   nothing. */
const SHIPPING_SCOPE = ['src/config/', 'src/lib/shipping/', 'src/next/screens/dhl/', 'server/'];
const allCode = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'server'))]
  .map((f) => ({ f: f.replace(ROOT + '/', ''), src: stripComments(read(f)) }));
const shippingCode = allCode.filter((x) => SHIPPING_SCOPE.some((pre) => x.f.startsWith(pre)));
const placeholder = allCode.filter((x) => /IMPORT_DUTY_RATE_PCT_PLACEHOLDER/.test(x.src));
if (placeholder.length) fail('the removed placeholder is DEFINED AGAIN in: ' + placeholder.map((x) => x.f).join(', '));
else pass('IMPORT_DUTY_RATE_PCT_PLACEHOLDER appears in NO code file (' + allCode.length + ' scanned)');
const multiplier = shippingCode.filter((x) => /\*\s*0\.045\b/.test(x.src));
if (multiplier.length) fail('the invented 0.045 duty multiplier is back in: ' + multiplier.map((x) => x.f).join(', '));
else pass('no invented 0.045 duty multiplier in the shipping scope (' + shippingCode.length + ' files)');
console.log('');

/* ---------- C. THE WIRING ---------- */
console.log('C. ONE ENGINE, WIRED EVERYWHERE');
const serverSrc = stripComments(read(join(ROOT, 'server/dhlApiProxy.ts')));
const wizardSrc = stripComments(read(join(ROOT, 'src/next/screens/dhl/DhlShipmentWizard.tsx')));
if (!/computeLandedCost\(/.test(serverSrc)) fail('the server must compose the landed cost through the ONE engine');
else pass('the server composes the landed cost through the engine');
if (!/computeLandedCost\(/.test(wizardSrc)) fail('the brand wizard must compose its fallback through the ONE engine');
else pass('the brand wizard composes its fallback through the engine');
if (/declaredValueGbp\s*\*\s*\(\s*[A-Z_]+\s*\/\s*100\s*\)/.test(serverSrc)) {
  fail('the server still multiplies the declared value by a hardcoded percentage for duty');
} else pass('the server does NO duty arithmetic of its own');
if (!/dutyState/.test(serverSrc)) fail('the server response must carry the duty\u2019s classification state');
else pass('the server response carries the duty state (classified / unclassified / not_applicable)');
const browserFiles = walk(join(ROOT, 'src'));
/* THE CHECK IS FOR AN IMPORT, NOT A MENTION. The engine's refusal text legitimately
   NAMES the server reader ("the publisher can be read directly (server/ukTariffLookup.ts)")
   because that is the required action a user is told to take; what must never happen
   is a browser file IMPORTING it, which would put a live customs call in the bundle.
   So the pattern is an import specifier, not a bare identifier, and comments are
   stripped so a §P7 comment cannot trip it either. */
const readerImporters = browserFiles.filter((f) =>
  /(from|import)\s*\(?\s*['"][^'"]*ukTariffLookup['"]/.test(stripComments(read(f))));
if (readerImporters.length) {
  fail('a BROWSER file imports the live tariff reader (it must stay server-side): ' +
    readerImporters.map((f) => f.replace(ROOT + '/', '')).join(', '));
} else pass('no browser file imports the live tariff reader (' + browserFiles.length + ' files scanned)');
console.log('');

/* ---------- F. THE SUPABASE TWIN CANNOT DRIFT ---------- */
console.log('F. THE SUPABASE TWIN AGREES WITH THE OWNER (no drift)');
const FUNCTIONS = '/Users/tadii/Desktop/1. Mercenta/supabase/functions';
const twinTable = read(join(FUNCTIONS, '_shared/ukGlobalTariff.ts'));
const twinEngine = read(join(FUNCTIONS, '_shared/dutyEngine.ts'));
const twinCalc = read(join(FUNCTIONS, '_shared/dhlCalc.ts'));

/** Pull `code|rate` pairs out of a tariff table, from either file's formatting. */
function ratePairs(src) {
  const pairs = [];
  const re = /commodityCode:\s*'(\d{8,10})'[\s\S]*?thirdCountryDutyPct:\s*([\d.]+)/g;
  let m;
  while ((m = re.exec(src)) !== null) pairs.push(m[1] + '|' + m[2]);
  return pairs.sort();
}
const ownerPairs = ratePairs(owner);
const twinPairs = ratePairs(twinTable);
if (ownerPairs.length === 0) fail('the OWNER table could not be read \u2014 a parity check that finds nothing is a FAILURE');
else if (ownerPairs.join(',') !== twinPairs.join(',')) {
  fail('THE TWIN HAS DRIFTED from the owner.\n      owner: ' + ownerPairs.join(', ') + '\n      twin:  ' + twinPairs.join(', '));
} else pass('the twin carries exactly the owner\u2019s ' + ownerPairs.length + ' commodity codes and rates');

/* THE DEFECT FIXED IN BOTH PLACES, NOT MIRRORED: the twin used to compute a flat
   4.5% duty and a bare 0.2 VAT, DEPLOYED and live. */
if (/\*\s*0\.045\b/.test(stripComments(twinCalc))) fail('the DEPLOYED twin still multiplies by the invented 0.045 duty');
else pass('the deployed twin carries NO invented 0.045 duty');
if (/estimatedVatGbp[\s\S]{0,80}\*\s*0\.2\b/.test(stripComments(twinCalc))) fail('the DEPLOYED twin still uses a bare 0.2 VAT rate');
else pass('the deployed twin carries NO bare 0.2 VAT rate');
if (!/computeLandedCost\(/.test(stripComments(twinCalc))) fail('the deployed twin must compose the landed cost through the twin engine');
else pass('the deployed twin composes the landed cost through the twin engine');
if (!/ratePct: null/.test(twinEngine)) fail('the twin engine must refuse a rate when the goods are unclassified');
else pass('the twin engine refuses a rate when the goods are unclassified');
if (!/Check when you can account for import VAT/.test(twinEngine)) fail('the twin must cite the postponed-VAT publication');
else pass('the twin cites the postponed-VAT publication');
console.log('');

/* ---------- D + E. THE RUNTIME, EXECUTED ---------- */
console.log('D + E. THE RUNTIME, EXECUTED (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p7-duty-'));
const probe = `
import { resolveDutyRate, dutyAmountGbp } from '${ROOT}/src/lib/shipping/dutyEngine.ts';
import { computeLandedCost, POSTPONED_VAT_RULE_TEXT, POSTPONED_VAT_SOURCE_LABEL } from '${ROOT}/src/lib/shipping/landedCost.ts';
import { UK_GLOBAL_TARIFF_RATES, UK_GLOBAL_TARIFF_RETRIEVED_ON } from '${ROOT}/src/config/ukGlobalTariff.ts';
import { parseDutyExpressionBase, readLiveUkGlobalTariffRate } from '${ROOT}/server/ukTariffLookup.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const eq = (a, b, m) => ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const nonEmpty = (s, m) => ok(typeof s === 'string' && s.trim().length > 0, m);
const DCTS = 'Developing Countries Trading Scheme (DCTS) - Standard Preferences';

/* D1. a classified code yields the PUBLISHER'S rate, with basis and source */
const c1 = resolveDutyRate({ hsCode: '0901210000' });
eq(c1.state, 'classified', 'a measured code is classified');
eq(c1.ratePct, 6, 'the coffee rate is the measured 6.00%');
eq(c1.matchedBy, 'exact', 'a 10-digit code matches exactly');
nonEmpty(c1.basis, 'a classified answer carries a BASIS');
nonEmpty(c1.source, 'a classified answer carries a SOURCE');
ok(c1.source.indexOf('HMRC') >= 0, 'the source names HMRC');
eq(c1.retrievedOn, UK_GLOBAL_TARIFF_RETRIEVED_ON, 'the source carries the retrieval date');
ok(c1.basis.indexOf('0901210000') >= 0, 'the basis names the commodity code');
eq(c1.requiresReview, false, 'a clean classified rate needs no review');

/* D2. the same code as a subheading, and with punctuation */
eq(resolveDutyRate({ hsCode: '09012100' }).matchedBy, 'subheading', 'an 8-digit code matches as a subheading');
eq(resolveDutyRate({ hsCode: '09012100' }).ratePct, 6, 'the subheading yields the same measured rate');
eq(resolveDutyRate({ hsCode: '3304.99.00.00' }).ratePct, 0, 'punctuation does not change the answer');
eq(resolveDutyRate({ hsCode: '3304990000' }).state, 'classified', 'a zero-rate code is still CLASSIFIED (never blank)');

/* D3. NO CODE -> unclassified, with a reason, and NEVER a rate */
const c3 = resolveDutyRate({ hsCode: null });
eq(c3.state, 'unclassified', 'no commodity code is unclassified');
eq(c3.ratePct, null, 'an unclassified duty has NO rate (explicitly null)');
nonEmpty(c3.reason, 'an unclassified duty states WHY');
nonEmpty(c3.requiredAction, 'an unclassified duty states the required action');
nonEmpty(c3.basis, 'an unclassified duty still carries a basis');
eq(c3.requiresReview, true, 'an unclassified duty is flagged for review');

/* D4. a 4-digit HEADING can never yield a rate */
const c4 = resolveDutyRate({ hsCode: '8215' });
eq(c4.state, 'unclassified', 'a heading-only code is unclassified');
eq(c4.ratePct, null, 'a heading yields NO rate');
eq(c4.matchedBy, 'heading', 'the heading match is reported');
ok(c4.headingRows.length >= 1, 'the heading match reports the rows it knows');
nonEmpty(c4.reason, 'the heading refusal states WHY');

/* D5. an unknown code is unclassified, never a default */
const c5 = resolveDutyRate({ hsCode: '9999999999' });
eq(c5.state, 'unclassified', 'an unknown code is unclassified');
eq(c5.ratePct, null, 'an unknown code yields NO rate');
eq(c5.matchedBy, 'none', 'the miss is reported as none');

/* D6. a MEASURED preference is applied; an UNMEASURED one is refused */
const c6 = resolveDutyRate({ hsCode: '0901210000', preferenceClaimed: DCTS });
eq(c6.state, 'classified', 'a preference claim keeps the answer classified');
eq(c6.ratePct, 2.5, 'the measured DCTS Standard rate (2.50%) is applied');
eq(c6.rateKind, 'preference', 'the rate kind is recorded as a preference');
eq(c6.preference.applied, true, 'the preference is marked applied');
nonEmpty(c6.preference.note, 'the preference outcome is stated');
const c7 = resolveDutyRate({ hsCode: '0901210000', preferenceClaimed: 'A Scheme Nobody Measured' });
eq(c7.ratePct, 6, 'an UNMEASURED preference is NOT applied (the Third country duty stands)');
eq(c7.preference.unverified, true, 'the unmeasured claim is flagged');
eq(c7.requiresReview, true, 'an unmeasured claim requires review');
ok(c7.reviewReasons.length > 0, 'the review reason is stated');

/* D7. EVERY pinned row answers with a basis and a source */
for (const row of UK_GLOBAL_TARIFF_RATES) {
  const r = resolveDutyRate({ hsCode: row.commodityCode });
  eq(r.state, 'classified', 'pinned row ' + row.commodityCode + ' is classified');
  nonEmpty(r.basis, 'pinned row ' + row.commodityCode + ' has a basis');
  nonEmpty(r.source, 'pinned row ' + row.commodityCode + ' has a source');
}

/* D8. the duty AMOUNT, and its refusal */
eq(dutyAmountGbp(1000, resolveDutyRate({ hsCode: '0901210000' })), 60, '6% of 1000 is 60');
eq(dutyAmountGbp(1000, resolveDutyRate({ hsCode: null })), null, 'no classification means NO duty amount');

if (fails === 0) console.log('    the executed engine resolved, refused and flagged exactly as specified');
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');

const probe2 = `
import { computeLandedCost, POSTPONED_VAT_RULE_TEXT, POSTPONED_VAT_SOURCE_LABEL } from '${ROOT}/src/lib/shipping/landedCost.ts';
import { parseDutyExpressionBase, readLiveUkGlobalTariffRate } from '${ROOT}/server/ukTariffLookup.ts';

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const eq = (a, b, m) => ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const nonEmpty = (s, m) => ok(typeof s === 'string' && s.trim().length > 0, m);

/* D9. POSTPONED VAT: a real cost line, NO cash at the border. */
const lc = computeLandedCost({
  goodsValueGbp: 1000, freightGbp: 100, hsCode: '0901210000',
  vatTreatment: 'standard', vatRatePct: 20, vatAccounting: 'postponed',
});
eq(lc.dutyGbp, 60, 'the duty is 6% of the 1000 goods value');
eq(lc.importVatGbp, 232, 'import VAT is 20% of (1000 + 100 + 60) = 232');
eq(lc.importVatDueAtBorderGbp, 0, 'under postponed accounting NO VAT cash is due at the border');
eq(lc.importVatPostponedGbp, 232, 'the postponed VAT is recorded as a real figure');
eq(lc.totalLandedCostGbp, 1392, 'the landed cost is goods + freight + duty + VAT');
eq(lc.requiresReview, false, 'a fully classified consignment needs no review');
for (const line of lc.lines) {
  nonEmpty(line.basis, 'landed-cost line ' + line.id + ' has a BASIS');
  nonEmpty(line.source, 'landed-cost line ' + line.id + ' has a SOURCE');
}
eq(lc.lines.length, 4, 'the landed cost shows four lines');
nonEmpty(POSTPONED_VAT_RULE_TEXT, 'the postponed-VAT rule is quoted');
ok(POSTPONED_VAT_SOURCE_LABEL.indexOf('Check when you can account for import VAT') >= 0,
   'the postponed-VAT source names the publication');

/* D10. AN UNCLASSIFIED DUTY yields NO total, and says what is missing. */
const lu = computeLandedCost({
  goodsValueGbp: 1000, freightGbp: 100, hsCode: null,
  vatTreatment: 'standard', vatRatePct: 20, vatAccounting: 'postponed',
});
eq(lu.dutyGbp, null, 'an unclassified duty is null, not zero');
eq(lu.importVatGbp, null, 'the VAT cannot be computed on an unknown duty');
eq(lu.totalLandedCostGbp, null, 'NO total is stated when a component is missing');
ok(lu.totalBasis.indexOf('cannot be stated') >= 0, 'the total states why it cannot be stated');
eq(lu.knownSubtotalGbp, 1100, 'the known subtotal covers only the known figures');
eq(lu.requiresReview, true, 'an unclassified consignment requires review');
ok(lu.reviewReasons.length > 0, 'the review reasons are stated');
for (const line of lu.lines) {
  nonEmpty(line.basis, 'unclassified line ' + line.id + ' still has a BASIS');
  nonEmpty(line.source, 'unclassified line ' + line.id + ' still has a SOURCE');
}
eq(lu.lines[2].notComputedReason !== null, true, 'the duty line states WHY it is not computed');
eq(lu.lines[0].notComputedReason, null, 'a computed line carries no not-computed reason');

/* D11. THE PRODUCTION VAT POSTURE computes NO tax figure (owner decision D3). */
const lp = computeLandedCost({
  goodsValueGbp: 1000, freightGbp: 100, hsCode: '0901210000',
  vatTreatment: 'configuration_required', vatAccounting: 'postponed',
});
eq(lp.importVatGbp, null, 'an unconfigured VAT posture computes NO VAT');
eq(lp.totalLandedCostGbp, null, 'and therefore no total');
ok(lp.reviewReasons.length > 0, 'the unconfigured posture is flagged');

/* E1. the publisher's duty expression parses correctly, and junk is REFUSED. */
eq(parseDutyExpressionBase('6.00 %'), 6, '6.00 % parses to 6');
eq(parseDutyExpressionBase('12.00 %'), 12, '12.00 % parses to 12');
eq(parseDutyExpressionBase('0.00 %'), 0, '0.00 % parses to 0');
eq(parseDutyExpressionBase('2.90 %'), 2.9, '2.90 % parses to 2.9');
eq(parseDutyExpressionBase('\u00a32.50 / kg'), null, 'a non-percentage expression is REFUSED (null)');
eq(parseDutyExpressionBase(''), null, 'an empty expression is refused');
eq(parseDutyExpressionBase(null), null, 'a missing expression is refused');

/* E2. a REAL captured payload shape yields the right rate, with a stubbed fetch. */
const payload = {
  data: {
    id: '31705', type: 'commodity',
    attributes: { formatted_description: 'Not decaffeinated' },
    relationships: { import_measures: { data: [{ id: 'M1', type: 'measure' }, { id: 'M2', type: 'measure' }] } },
  },
  included: [
    { id: 'M1', type: 'measure', relationships: {
        measure_type: { data: { id: '103' } },
        geographical_area: { data: { id: '1011' } },
        duty_expression: { data: { id: 'M1-de' } } } },
    { id: 'M2', type: 'measure', relationships: {
        measure_type: { data: { id: '142' } },
        geographical_area: { data: { id: 'DCTS' } },
        duty_expression: { data: { id: 'M2-de' } } } },
    { id: '103', type: 'measure_type', attributes: { description: 'Third country duty' } },
    { id: '142', type: 'measure_type', attributes: { description: 'Tariff preference' } },
    { id: '1011', type: 'geographical_area', attributes: { description: 'ERGA OMNES' } },
    { id: 'DCTS', type: 'geographical_area', attributes: { description: 'Developing Countries Trading Scheme (DCTS) - Standard Preferences' } },
    { id: 'M1-de', type: 'duty_expression', attributes: { base: '6.00 %' } },
    { id: 'M2-de', type: 'duty_expression', attributes: { base: '2.50 %' } },
  ],
};
const live = await readLiveUkGlobalTariffRate('0901210000', async () => ({ ok: true, status: 200, json: async () => payload }));
eq(live.ok, true, 'a real payload is read successfully');
eq(live.row.thirdCountryDutyPct, 6, 'the ERGA OMNES Third country duty is extracted');
eq(live.row.preferenceDutyPct['Developing Countries Trading Scheme (DCTS) - Standard Preferences'], 2.5,
   'the measured preferential rate is extracted');
eq(live.row.commodityDescription, 'Not decaffeinated', 'the commodity description is taken from the publisher');
eq(live.reason, null, 'a successful read carries no failure reason');

/* E3. a publisher failure is a FAILURE, never a substitute rate. */
const bad = await readLiveUkGlobalTariffRate('0901210000', async () => ({ ok: false, status: 404, json: async () => ({}) }));
eq(bad.ok, false, 'HTTP 404 is reported as a failure');
eq(bad.row, null, 'a failed read yields NO row (never a substituted rate)');
nonEmpty(bad.reason, 'a failed read states the reason');

/* E4. a payload with NO Third country duty is refused, not defaulted to zero. */
const noRate = await readLiveUkGlobalTariffRate('0901210000', async () => ({ ok: true, status: 200, json: async () => ({
  data: { id: 'x', type: 'commodity', attributes: { formatted_description: 'x' }, relationships: { import_measures: { data: [] } } },
  included: [],
}) }));
eq(noRate.ok, false, 'a record with no Third country duty is a FAILURE, not a 0% rate');
eq(noRate.row, null, 'and yields no row');

/* E5. a code too short never reaches the publisher. */
let called = false;
const short = await readLiveUkGlobalTariffRate('0901', async () => { called = true; return { ok: true, status: 200, json: async () => ({}) }; });
eq(called, false, 'a heading-only code does NOT call the publisher');
eq(short.ok, false, 'a heading-only code is refused');

if (fails === 0) console.log('    the executed engine behaved exactly as specified');
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe2.mjs'), probe2, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
/* The probes use TOP-LEVEL AWAIT (the live reader is async), so they are bundled
   as ESM, not CJS — esbuild refuses top-level await in CJS output. */
function runProbe(entry, out) {
  const bundle = spawnSync(esbuild, [
    entry, '--bundle', '--format=esm', '--platform=node', '--log-level=error',
    '--alias:@=' + join(ROOT, 'src'), '--outfile=' + out,
  ], { cwd: ROOT, encoding: 'utf8' });
  if (bundle.status !== 0) {
    fail('esbuild could not bundle ' + entry + ': ' + (bundle.stderr || '').trim().slice(0, 400));
    return 1;
  }
  const res = spawnSync(process.execPath, [out], { cwd: ROOT, encoding: 'utf8' });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  return res.status ?? 1;
}

const s1 = runProbe(join(probeDir, 'probe.mjs'), join(probeDir, 'probe.mjs.bundle.mjs'));
if (s1 === 0) pass('the duty engine resolved, refused and flagged exactly as specified (D1\u2013D8)');
else fail('the executed duty-engine probe FAILED (see PROBE FAIL lines above)');

const s2 = runProbe(join(probeDir, 'probe2.mjs'), join(probeDir, 'probe2.mjs.bundle.mjs'));
if (s2 === 0) pass('the landed cost, postponed VAT and the live reader behaved exactly as specified (D9\u2013E5)');
else fail('the executed landed-cost / reader probe FAILED (see PROBE FAIL lines above)');

console.log('');
console.log('DUTY_ENGINE: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);




