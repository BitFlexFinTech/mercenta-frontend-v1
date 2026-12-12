#!/usr/bin/env node
/**
 * §R8-M1 (2026-12-12) — GATE: THE BRAND'S ONBOARDING ANSWERS HAVE ONE PERSISTENCE OWNER, AND THEY SURVIVE A RELOAD.
 *
 * WHY THIS EXISTS. The 8-step brand onboarding flow collects the brand's answers
 * through `onUpdateProfile` → `setBrandProfile` — a React state setter — and NOTHING
 * wrote them anywhere, so they did not survive a reload. Only the SIGNED AGREEMENTS
 * persisted (they go to `brand_agreements`), and the surface still said "Draft saved".
 * Milestone R8-M1 gives the answers ONE persistence owner and makes the surface honest.
 *
 * WHAT IT CHECKS.
 *   A. EXECUTED (esbuild + node): the REAL `src/data/api.ts` owner is bundled and RUN
 *      against a DURABLE adapter injected through the existing persistence port, so the
 *      behaviour is MEASURED — a draft SAVES and is reported durable, it LOADS back
 *      whole after a reload, a brand with NO canonical onboarding record is REFUSED
 *      (never fabricated), and an empty tenant is REFUSED.
 *   B. DISCOVERED: the data layer exports the ONE save owner and the reload reader; the
 *      owner writes through the EXISTING persistence port onto the canonical onboarding
 *      record (`profileDraft`); the canonical type carries it; the screen wires both; the
 *      surface renders the REAL state; and the false "Draft saved" claim is GONE.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If a file this gate must read is
 * absent, it exits NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: (1) delete the `saveBrandOnboardingDraft` export from `src/data/api.ts`
 * (this gate must FAIL); or (2) put the false claim back into `BrandOnboardingView.tsx`
 * (the "no false claim" check must FAIL). Restore byte-identical afterwards.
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

/** A comment is not a claim — the REPOINTED notes that QUOTE the old message are not live. */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');

const API = 'src/data/api.ts';
const TYPES = 'src/types.ts';
const PORT = 'src/data/domainRepository.ts';
const STORE = 'src/data/acquisitionStore.ts';
const SCREEN = 'src/next/screens/brand/BrandOnboardingScreen.tsx';
const VIEW = 'src/next/screens/brand/BrandOnboardingView.tsx';

console.log('BRAND ONBOARDING PERSISTENCE (R8-M1) — ONE OWNER, AND A REAL RELOAD\n');

/* ---------- RULE 10 §5 — a check that finds nothing is a FAILURE ---------- */
const REQUIRED = [API, TYPES, PORT, STORE, SCREEN, VIEW];
const missing = REQUIRED.filter((f) => !exists(f));
if (missing.length) {
  fail('a file this gate must read is ABSENT — a check that finds nothing is a FAILURE: ' + missing.join(', '));
  console.log('\nBRAND_ONBOARDING_PERSISTENCE_FAIL');
  process.exit(1);
}

/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL OWNER IS BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'r8m1-'));
const probe = `
const api = await import(${JSON.stringify(join(ROOT, API))});
const repo = await import(${JSON.stringify(join(ROOT, PORT))});
const store = await import(${JSON.stringify(join(ROOT, STORE))});

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };

/* A DURABLE adapter that keeps rows in memory — the SAME contract as the Supabase
   adapter (idempotent by canonical id; hydrate returns what was written). */
class FakeDurable {
  backend = 'supabase';
  durable = true;
  rows = new Map();
  async persistBrandOnboarding(o, tenantId) {
    this.rows.set(o.id, { payload: o, tenant_id: tenantId, brand_id: o.brandId });
    return { ok: true, backend: 'supabase', durable: true, table: 'brand_onboarding', id: o.id };
  }
  async hydrate() {
    const s = repo.emptyHydratedState();
    s.brandOnboarding = [...this.rows.values()].map((r) => r.payload);
    return s;
  }
  async flush() {}
}
repo.setDomainRepository(new FakeDurable());

const record = store.saveOnboarding({
  id: 'onb-probe', brandId: 'brand-probe', businessName: 'Probe', category: 'Home',
  track: 'financed', status: 'initiated', steps: [], origin: 'manual_creation',
  initiatedAt: new Date().toISOString(), initiatedBy: 'probe',
});
ok(record.id === 'onb-probe', 'the canonical onboarding record was created');

const profile = { businessName: 'Probe Co', region: 'europe', nation: 'United Kingdom', taxId: 'GB1', email: 'a@b.co', phone: '', signatory: 'A B', agreed: false, bic: '', iban: '', payoutCurrency: 'GBP', dhlConnected: false, onboarded: false, fulfillmentTrack: 'unassigned', complianceGateStatus: 'blocked', category: 'Home' };

const saved = await api.saveBrandOnboardingDraft(profile, 'brand-probe');
ok(saved.ok === true, 'the draft SAVED (ok true)');
ok(saved.durable === true, 'the draft is reported DURABLE (the durable adapter is active)');
ok(saved.onboardingId === 'onb-probe', 'the draft names the canonical onboarding record');

const loaded = await api.loadBrandOnboardingDraft('brand-probe');
ok(Boolean(loaded) && loaded.businessName === 'Probe Co', 'the draft LOADED back after a reload (read from the durable record)');
ok(Boolean(loaded) && loaded.category === 'Home', 'the WHOLE profile round-trips, not just one field');

const refused = await api.saveBrandOnboardingDraft(profile, 'brand-unknown');
ok(refused.ok === false && refused.error === 'NO_ONBOARDING_RECORD', 'a brand with NO canonical record is REFUSED (never fabricated)');

const noTenant = await api.saveBrandOnboardingDraft(profile, '');
ok(noTenant.ok === false && noTenant.error === 'NO_TENANT', 'an empty tenant is REFUSED');

console.log('    executed probe: ' + (fails === 0 ? 'all assertions held' : fails + ' FAILED'));
process.exit(fails === 0 ? 0 : 1);
`;

writeFileSync(join(probeDir, 'probe.mjs'), probe, 'utf8');
writeFileSync(join(probeDir, 'noop.mjs'), 'export {};\n', 'utf8');

const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const bundle = spawnSync(esbuild, [
  join(probeDir, 'probe.mjs'), '--bundle', '--format=esm', '--platform=node', '--log-level=error',
  '--alias:@=' + join(ROOT, 'src'),
  '--alias:dotenv/config=' + join(probeDir, 'noop.mjs'),
  /* `src/lib/supabase.ts` reads `import.meta.env` at module scope (Vite inlines it in
     the browser build); node has no `import.meta.env`, so it is defined as an empty
     object here — the probe injects its OWN adapter and never touches Supabase. */
  '--define:import.meta.env={}',
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the onboarding-draft probe: ' + (bundle.stderr || '').trim().slice(0, 500));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: save → reload → refusal');
  else fail('the executed onboarding-draft probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. ONE OWNER, WIRED, AND NO FALSE CLAIM ---------- */
console.log('B. THE OWNER IS THE ONLY WRITER, THE SCREEN WIRES IT, AND NO SURFACE CLAIMS A SAVE THAT DID NOT HAPPEN');
const api = read(API);
const types = read(TYPES);
const screen = read(SCREEN);
const view = read(VIEW);
const viewCode = stripComments(view);

const pairs = [
  ['the data layer EXPORTS the ONE save owner', /export async function saveBrandOnboardingDraft\(/.test(api)],
  ['the data layer EXPORTS the reload reader', /export async function loadBrandOnboardingDraft\(/.test(api)],
  ['the owner writes through the EXISTING persistence port (no second mechanism)', /getDomainRepository\(\)/.test(api)],
  ['the owner persists onto the canonical onboarding record (profileDraft)', /profileDraft:\s*profile/.test(api)],
  ['the reader reads the DURABLE record through the port', /getDomainRepository\(\)\.hydrate\(/.test(api)],
  ['a brand with no canonical record is REFUSED, never fabricated', /NO_ONBOARDING_RECORD/.test(api)],
  ['the canonical onboarding record carries the answers (profileDraft)', /profileDraft\?:\s*BrandProfile/.test(types)],
  ['the screen LOADS the saved draft for a brand session', /loadBrandOnboardingDraft\(brandId\)/.test(screen)],
  ['the screen SAVES the answers as they change', /saveBrandOnboardingDraft\(brandProfile,\s*brandId\)/.test(screen)],
  ['the screen reports the REAL save state to the surface', /draftStatus=\{draftStatus\}/.test(screen)],
  ['the surface renders the REAL save state', /draftStatus === 'saved'/.test(view) && /draftStatus === 'saving'/.test(view)],
  ['the false "Draft saved" claim is GONE (comments excluded)', !/Draft saved/.test(viewCode)],
];
for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }

console.log('');
if (failures === 0) console.log('BRAND_ONBOARDING_PERSISTENCE_PASS');
else console.log(`BRAND_ONBOARDING_PERSISTENCE_FAIL — ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
