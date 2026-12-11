#!/usr/bin/env node
/**
 * §P10 (2026-12-11) — GATE: DEMO AND LIVE CAN NEVER MIX.
 *
 * WHY THIS EXISTS. The platform has ONE environment owner, `src/config/environment.ts`
 * (the ONE switch), and the owner's rule is that `demo.mercenta.co.uk` shows the
 * platform's own sample data while `app.mercenta.co.uk` shows LIVE data only — an empty
 * platform is the CORRECT live state, and a provider with no configured credentials is
 * UNAVAILABLE, never silently simulated. Every one of those statements is a BEHAVIOUR, so
 * this gate EXECUTES the switch rather than reading it, and it then DISCOVERS the two ways
 * the separation could be broken: a repository read that serves a seed without passing it
 * through `seedFallback`, and a second module that decides demo/live for itself.
 *
 * THE THREE SECTIONS.
 *   A. EXECUTED (esbuild + node, four states): a demo seed is served in demo and REFUSED
 *      in live; an unconfigured provider stays simulated in demo and becomes UNAVAILABLE in
 *      live; the ADDRESS decides the mode and REFUSES both a switch and a reset that would
 *      contradict it; and exactly one of the two getters is true in every state.
 *   B. DISCOVERED: every SEED-returning read in the data layer passes through
 *      `seedFallback`, so a newly added fallback that forgets it fails this gate.
 *   C. DISCOVERED: `src/config/environment.ts` is the ONLY module that reads the build
 *      environment — the stale `DEMO_MODE = true` second source of truth (removed in
 *      §Batch-0) cannot come back.
 */
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');

console.log('DEMO AND LIVE SEPARATION — the ONE switch, executed and discovered\n');

/* ---------- A. THE SWITCH'S RULES, EXECUTED ---------- */
console.log('A. THE SWITCH, EXECUTED IN FOUR STATES (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'p10-env-'));
const envPath = join(ROOT, 'src/config/environment.ts');
const probePart1 = `
const CASE = process.env.PROBE_CASE || 'default';
const store = {};
const storage = {
  getItem: (k) => (Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
if (CASE === 'remembered-live') store['mercenta.environment.v1'] = 'live';
if (CASE === 'host-app') {
  globalThis.window = { location: { hostname: 'app.mercenta.co.uk' } };
  store['mercenta.environment.v1'] = 'demo';
}
if (CASE === 'host-demo') {
  globalThis.window = { location: { hostname: 'demo.mercenta.co.uk' } };
  store['mercenta.environment.v1'] = 'live';
}
globalThis.localStorage = storage;

/* The module body runs HERE, on the dynamic import, so it sees the stubs above. */
const env = await import('${envPath}');

let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.log('    PROBE FAIL [' + CASE + ']: ' + msg); } };
const eq = (a, b, msg) => ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')');
const seed = [1, 2, 3];
`;
const probePart2 = `
if (CASE === 'default') {
  eq(env.environmentMode(), 'demo', 'with no override and no address the build default is demo');
  eq(env.buildDefaultEnvironmentMode(), 'demo', 'the build-time default is demo (only the exact value live is live)');
  const out = env.seedFallback(seed);
  eq(out.length, 3, 'demo: a repository seed fallback returns the seed');
  ok(out !== seed, 'demo: the seed is returned as a COPY, never the owner array');
  eq(env.environmentDefaultMode('simulation'), 'simulation', 'demo: an unconfigured provider stays SIMULATED');
  eq(env.isEnvironmentModeHostFixed(), false, 'no address resolves here, so the mode is not host-fixed');
  eq(env.isEnvironmentOverridden(), false, 'nothing was overridden at load');
  env.setEnvironmentMode('live');
  eq(env.environmentMode(), 'live', 'where no address fixes the mode, an operator MAY switch to live');
  eq(env.isEnvironmentOverridden(), true, 'the switch is recorded as an override');
  eq(env.seedFallback(seed).length, 0, 'live: NO seed can be served — an empty platform is the correct live state');
  eq(env.environmentDefaultMode('simulation'), 'available', 'live: an unconfigured provider is UNAVAILABLE, never silently simulated');
  env.resetEnvironmentMode();
  eq(env.environmentMode(), 'demo', 'reset returns to the effective default');
}

if (CASE === 'remembered-live') {
  eq(env.environmentMode(), 'live', 'a remembered live choice is honoured where no address fixes the mode');
  eq(env.seedFallback(seed).length, 0, 'live: NO seed can be served');
  eq(env.environmentDefaultMode('simulation'), 'available', 'live: an unconfigured provider is UNAVAILABLE');
  eq(env.environmentDefaultMode('configured'), 'configured', 'live: a configured provider keeps its own mode');
  eq(env.environmentDefaultMode('test_environment'), 'test_environment', 'live: a non-simulation default is untouched');
  eq(env.environmentDefaultMode('live'), 'live', 'live: a live default is untouched');
}

if (CASE === 'host-app') {
  eq(env.environmentMode(), 'live', 'THE ADDRESS DECIDES: app.mercenta.co.uk is LIVE even though the remembered value says demo');
  eq(env.isEnvironmentModeHostFixed(), true, 'the address fixes the mode');
  env.setEnvironmentMode('demo');
  eq(env.environmentMode(), 'live', 'SET IS REFUSED: sample data can never be forced in front of the live address');
  env.resetEnvironmentMode();
  eq(env.environmentMode(), 'live', 'reset cannot escape the address either');
  eq(env.seedFallback(seed).length, 0, 'live: no seeded row on the live address');
}

if (CASE === 'host-demo') {
  eq(env.environmentMode(), 'demo', 'THE ADDRESS DECIDES: demo.mercenta.co.uk is DEMO even though the remembered value says live');
  eq(env.isEnvironmentModeHostFixed(), true, 'the address fixes the mode');
  env.setEnvironmentMode('live');
  eq(env.environmentMode(), 'demo', 'SET IS REFUSED on the demo address');
  eq(env.seedFallback(seed).length, 3, 'demo: seeded rows ARE served');
}

ok(env.isDemoEnvironment() !== env.isLiveEnvironment(), 'exactly one of demo/live is true, in every state');
console.log('    [' + CASE + '] ' + (fails === 0 ? 'resolved exactly as specified' : fails + ' PROBE FAIL(s)'));
process.exit(fails === 0 ? 0 : 1);
`;
writeFileSync(join(probeDir, 'probe.mjs'), probePart1 + probePart2, 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'), '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the environment probe: ' + (bundle.stderr || '').trim().slice(0, 300));
} else {
  for (const probeCase of ['default', 'remembered-live', 'host-app', 'host-demo']) {
    const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
      cwd: ROOT, encoding: 'utf8', env: { ...process.env, PROBE_CASE: probeCase }, timeout: 120000,
    });
    const text = (res.stdout || '') + (res.stderr || '');
    if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
    if ((res.status ?? 1) === 0) pass('the ' + probeCase + ' state resolved exactly as specified');
    else fail('the executed environment probe FAILED for the ' + probeCase + ' state (see PROBE FAIL lines above)');
  }
}
console.log('');

/* ---------- B. THE DATA LAYER CANNOT SERVE A SEED IN LIVE ---------- */
console.log('B. THE DATA LAYER CANNOT SERVE A SEED IN LIVE (discovered, not retyped)');
const apiSrc = read('src/data/api.ts');
const inlineSeedReturns = [...apiSrc.matchAll(/data:\s*([^,\n}]+),\s*source:\s*'seed'/g)].map((m) => m[1].trim());
if (inlineSeedReturns.length < 4) {
  fail('only ' + inlineSeedReturns.length + ' inline seed returns were found in src/data/api.ts — a check that finds nothing (or almost nothing) is a FAILURE');
} else {
  const unguarded = inlineSeedReturns.filter((e) => !/^seedFallback\s*\(/.test(e));
  if (unguarded.length) fail('a repository read returns a seed WITHOUT seedFallback, so LIVE could serve a sample row: ' + unguarded[0]);
  else pass(inlineSeedReturns.length + ' inline seed returns all pass through seedFallback');
}

const apiLines = apiSrc.split('\n');
const seedSites = [];
apiLines.forEach((l, i) => { if (/source:\s*'seed'/.test(l)) seedSites.push(i); });
if (seedSites.length === 0) {
  fail('no seed-returning read was found at all — the discovery has stopped matching the data layer');
} else {
  const byBlock = [];
  const resultsOnly = [];
  const unguardedSites = [];
  for (const i of seedSites) {
    const window = apiLines.slice(Math.max(0, i - 30), i + 1).join('\n');
    if (/seedFallback\s*\(/.test(window)) byBlock.push(i + 1);
    else if (/\{\s*ok:/.test(apiLines[i])) resultsOnly.push(i + 1);
    else unguardedSites.push(i + 1);
  }
  if (unguardedSites.length) {
    fail('seed site(s) at line(s) ' + unguardedSites.join(', ') + ' serve a seed with no seedFallback in the same block — in LIVE that is a fake row');
  } else pass(byBlock.length + ' seed returns are block-guarded by seedFallback');
  /* The ONE permitted exception: a MUTATION result ({ ok: … }), which returns no data — and
     it must really be that shape, so a read cannot hide behind it. */
  if (resultsOnly.length > 1) fail(resultsOnly.length + ' seed results return no data but claim { ok: } — expected exactly 1 (a mutation result)');
  else if (resultsOnly.length === 1) pass('the one non-read seed result at line ' + resultsOnly[0] + ' is a mutation result ({ ok: }) returning no data');
  else fail('the mutation result that returns { ok: true, source: seed } was not found — it was the ONE documented exception');
}
console.log('');

/* ---------- C. ONE OWNER FOR THE DEMO/LIVE DECISION ---------- */
console.log('C. ONE OWNER FOR THE DEMO/LIVE DECISION (discovered)');
const stripComments = (t) =>
  t.replace(/\/\*[\s\S]*?\*\//g, (m) => '\n'.repeat((m.match(/\n/g) || []).length))
   .replace(/(^|[^:])\/\/[^\n]*/g, (m, p) => p + '\n');
const walk = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.tsx?$/.test(e.name)) out.push(p);
  }
  return out;
};
const sources = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'server'))];
const envReaders = sources.filter((f) => /VITE_ENVIRONMENT/.test(stripComments(readFileSync(f, 'utf8')))).map((f) => f.slice(ROOT.length + 1));
if (sources.length < 100) fail('only ' + sources.length + ' source files were discovered — the walk has stopped matching the project');
else pass(sources.length + ' source files were scanned');
if (envReaders.length !== 1 || envReaders[0] !== 'src/config/environment.ts') {
  fail('the build environment must be read by src/config/environment.ts ALONE, but it is read by: ' + (envReaders.join(', ') || 'nobody'));
} else pass('the build environment is read by the ONE switch and nowhere else');
const secondDeciders = sources
  .filter((f) => /(?:const|let|var|export const)\s+DEMO_MODE\b/.test(stripComments(readFileSync(f, 'utf8'))))
  .map((f) => f.slice(ROOT.length + 1));
if (secondDeciders.length) fail('a second demo/live decision-maker exists (DEMO_MODE): ' + secondDeciders.join(', '));
else pass('no module declares its own DEMO_MODE — the switch is the only decision');
console.log('');

console.log('DEMO_LIVE_SEPARATION: ' + (failures === 0 ? 'PASS' : 'FAIL (' + failures + ')'));
process.exit(failures === 0 ? 0 : 1);
