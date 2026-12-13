#!/usr/bin/env node
/**
 * §R38 / OWNER DECISION 4 (2026-12-12) — GATE: THE DEMO ADDRESS CANNOT READ THE APP PROJECT, AND THE APP
 * ADDRESS CANNOT READ THE DEMO PROJECT.
 *
 * WHY THIS EXISTS. ONE build now carries BOTH projects' PUBLIC keys and chooses by ADDRESS (owner decision
 * 4). That is deliberately the smallest change — but it creates a class of bug that no typecheck and no
 * build can see: a stale value, a copy-paste or a "helpful fallback" that hands the DEMO project's key to
 * the APP address, which would show sample data to a real brand. This gate EXECUTES the resolver, so the
 * behaviour is measured rather than argued.
 *
 * WHAT IT CHECKS.
 *   A. EXECUTED (esbuild + node): the REAL `src/config/supabaseProjects.ts` is bundled and RUN with a
 *      known env, and the mapping is MEASURED for every address — demo → the demo project; app → the app
 *      project; app with NO app project configured → EMPTY credentials (fails closed and NEVER borrows the
 *      demo project); localhost / unknown → the demo project.
 *   B. DISCOVERED: no service-role key NAME is read anywhere under `src/**`, and `src/lib/supabase.ts`
 *      takes its credentials from the ONE owner rather than reading a Supabase env name itself.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE: a missing module or an unreadable resolver exits
 * NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: make the app branch fall back to the demo credentials → the executed probe FAILS;
 * then restore the file byte-identical.
 */
import { readFileSync, mkdtempSync, existsSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const ROOT = join(import.meta.dirname, '..');
const OWNER = join(ROOT, 'src/config/supabaseProjects.ts');
const CLIENT = join(ROOT, 'src/lib/supabase.ts');

let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks += 1;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

console.log('\n── §R38 ADDRESS → PROJECT SEPARATION ──');

test('the ONE owner of the address→project mapping exists', existsSync(OWNER), OWNER);
if (!existsSync(OWNER)) {
  console.log(`\nSEPARATION_FAIL (${failures} of ${checks})`);
  process.exit(1);
}

/* ── A. EXECUTE THE REAL RESOLVER ───────────────────────────────────────────── */
const dir = mkdtempSync(join(tmpdir(), 'sep-'));
const bundle = join(dir, 'supabaseProjects.mjs');
let mod = null;
try {
  esbuild.buildSync({
    entryPoints: [OWNER],
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: bundle,
    logLevel: 'silent',
  });
  mod = await import(pathToFileURL(bundle).href);
} catch (e) {
  test('the resolver bundles and loads', false, String(e));
}
test('the resolver bundles and loads', mod !== null);

/* A known env: the two projects hold COMPLETELY different values, so any cross-over is visible. */
const DEMO = { url: 'https://demo-project.supabase.test', publicKey: 'DEMO_PUBLIC_KEY' };
const APP = { url: 'https://app-project.supabase.test', publicKey: 'APP_PUBLIC_KEY' };
const withBoth = (key) =>
  ({ VITE_SUPABASE_URL: DEMO.url, VITE_SUPABASE_ANON_KEY: DEMO.publicKey,
     VITE_APP_SUPABASE_URL: APP.url, VITE_APP_SUPABASE_ANON_KEY: APP.publicKey })[key];
const withDemoOnly = (key) =>
  ({ VITE_SUPABASE_URL: DEMO.url, VITE_SUPABASE_ANON_KEY: DEMO.publicKey })[key];
const none = () => undefined;

const run = (host, read) => (mod ? mod.credentialsForHost(host, read) : { url: '?', publicKey: '?' });
const idOf = (host) => (mod ? mod.projectIdForHost(host) : '?');

if (mod) {
  test('DEMO address → the demo project', idOf('demo.mercenta.co.uk') === 'demo', idOf('demo.mercenta.co.uk'));
  test('APP address → the app project', idOf('app.mercenta.co.uk') === 'app', idOf('app.mercenta.co.uk'));
  test('localhost → the demo project (the same fail-safe the data mode uses)', idOf('localhost') === 'demo', idOf('localhost'));
  test('an unknown host → the demo project', idOf('not-mercenta.example.com') === 'demo', idOf('not-mercenta.example.com'));

  const demoOnDemo = run('demo.mercenta.co.uk', withBoth);
  test("the DEMO address gets the DEMO project's url and public key",
    demoOnDemo.url === DEMO.url && demoOnDemo.publicKey === DEMO.publicKey, JSON.stringify(demoOnDemo));
  test('THE RULE: the DEMO address can NOT read the app project',
    demoOnDemo.url !== APP.url && demoOnDemo.publicKey !== APP.publicKey);

  const appOnApp = run('app.mercenta.co.uk', withBoth);
  test("the APP address gets the APP project's url and public key",
    appOnApp.url === APP.url && appOnApp.publicKey === APP.publicKey, JSON.stringify(appOnApp));
  test('THE RULE: the APP address can NOT read the demo project',
    appOnApp.url !== DEMO.url && appOnApp.publicKey !== DEMO.publicKey);

  const appNoProject = run('app.mercenta.co.uk', withDemoOnly);
  test('with NO app project configured, the APP address FAILS CLOSED (no credentials at all)',
    !appNoProject.url && !appNoProject.publicKey, JSON.stringify(appNoProject));
  test('with NO app project configured, the APP address does NOT borrow the demo project',
    appNoProject.url !== DEMO.url && appNoProject.publicKey !== DEMO.publicKey);
  test('with NO app project configured, the DEMO address still works (nothing is broken by waiting)',
    run('demo.mercenta.co.uk', withDemoOnly).url === DEMO.url);
  test('an entirely empty env yields no credentials for either address (never invented)',
    !run('demo.mercenta.co.uk', none).url && !run('app.mercenta.co.uk', none).url);

  /* §R39 (2026-12-13) — THE FUNCTIONS BASE FOLLOWS THE SAME ADDRESS→PROJECT MAPPING, proved by execution.
     The base used to be DEMO-ONLY; §R38 made the functions per-project, so it must follow the address. */
  const fb = (host, read) => (typeof mod?.functionsBaseForHost === 'function' ? mod.functionsBaseForHost(host, read) : '?');
  test('the ONE owner exposes the functions base (§R39)', typeof mod?.functionsBaseForHost === 'function');
  test("the DEMO address gets the DEMO project's functions base",
    fb('demo.mercenta.co.uk', withBoth) === `${DEMO.url}/functions/v1`, String(fb('demo.mercenta.co.uk', withBoth)));
  test("the APP address gets the APP project's functions base (§R39 — it used to be null)",
    fb('app.mercenta.co.uk', withBoth) === `${APP.url}/functions/v1`, String(fb('app.mercenta.co.uk', withBoth)));
  test("THE RULE: the APP address's functions base is NOT the demo project's",
    fb('app.mercenta.co.uk', withBoth) !== `${DEMO.url}/functions/v1`);
  test("with NO app project configured, the APP functions base FAILS CLOSED (null, never the demo's)",
    fb('app.mercenta.co.uk', withDemoOnly) === null, String(fb('app.mercenta.co.uk', withDemoOnly)));
  test('an empty env yields no functions base for either address (never invented)',
    fb('demo.mercenta.co.uk', none) === null && fb('app.mercenta.co.uk', none) === null);
}

/* ── B. THE BROWSER CAN NEVER REACH A PRIVILEGED KEY ────────────────────────── */
const walk = (d) => readdirSync(d).flatMap((f) => {
  const p = join(d, f);
  if (statSync(p).isDirectory()) return walk(p);
  return /\.(ts|tsx)$/.test(p) ? [p] : [];
});
const srcFiles = existsSync(join(ROOT, 'src')) ? walk(join(ROOT, 'src')) : [];
test('the src tree was discovered (a scan of nothing is a FAILURE)', srcFiles.length > 50, `${srcFiles.length} files`);
const banned = ['service_role', 'SERVICE_ROLE', 'SUPABASE_SECRET_KEY', 'supabase_secret'];
const offenders = [];
for (const f of srcFiles) {
  const text = readFileSync(f, 'utf8');
  for (const term of banned) if (text.includes(term)) offenders.push(`${relative(ROOT, f)} :: ${term}`);
}
test('no privileged (service-role) key NAME is read anywhere under src/** (the browser must never hold it)',
  offenders.length === 0, offenders.join(' · '));
test('src/lib/supabase.ts takes its credentials from the ONE owner (not a raw Supabase env name)',
  existsSync(CLIENT) && readFileSync(CLIENT, 'utf8').includes('credentialsForHost'),
  existsSync(CLIENT) ? 'credentialsForHost not referenced' : 'client missing');

/* §R39 (2026-12-13) — the CLIENT's function base must come from the SAME owner, and must no longer be
   demo-gated. Both halves are checked, so a revert to the demo-only gate FAILS this gate. */
const PLATFORM_CLIENT = join(ROOT, 'src/lib/api/platformClient.ts');
const platformClient = existsSync(PLATFORM_CLIENT) ? readFileSync(PLATFORM_CLIENT, 'utf8') : '';
test('src/lib/api/platformClient.ts was discovered (a scan of nothing is a FAILURE)', platformClient.length > 0);
const sfb = (platformClient.match(/function supabaseFunctionsBase\s*\([^)]*\)\s*:[^{]*\{([^}]*)\}/) || [])[1] || '';
test('§R39 — supabaseFunctionsBase() takes its base from the ONE owner (functionsBaseForHost)',
  sfb.includes('functionsBaseForHost'), sfb ? 'body found' : 'supabaseFunctionsBase() not found');
test('§R39 — supabaseFunctionsBase() is NO LONGER demo-gated (the old §Stage 0.3j contract)',
  sfb.length > 0 && !sfb.includes('isDemoEnvironment'));

console.log(`\n[separation] ${checks - failures}/${checks} checks pass`);
console.log(`SEPARATION_${failures === 0 ? 'PASS' : `FAIL (${failures} of ${checks})`}`);
process.exit(failures === 0 ? 0 : 1);
