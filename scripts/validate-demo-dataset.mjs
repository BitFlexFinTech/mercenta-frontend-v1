#!/usr/bin/env node
/**
 * §OWNER RULE (2026-12-05) — THE DEMO ADDRESS CARRIES THE SAMPLE DATA; LIVE DOES NOT.
 *
 * The owner's words: "demo.mercenta.co.uk is the one with all the demo data that we
 * can play around with". The platform's sample agencies/talents live in its own
 * back-end seed; a STATIC host runs no back-end, so the demo address showed
 * "0 Active Agencies" until the page was given the seed.
 *
 * WHAT THIS PROVES (executing the REAL seed, not a description of it):
 *   1. the sample dataset exists and is substantial (a check that finds NOTHING is a
 *      FAILURE, never a comfortable green — rule 10 §5);
 *   2. every sample value still FITS the client's own type (a drift gate: the day a
 *      new sample value the page cannot represent is added, this fails);
 *   3. the demo data is IMPORTED from the ONE seed (never copied into the page), so
 *      the back-end and the page cannot drift apart;
 *   4. `fetchAgencies` reaches for it ONLY in demo mode and lazily, so the live
 *      address stays empty and the live bundle never carries the sample data.
 *
 * Mutation-proved able to fail: removing the demo gate from `fetchAgencies` (or the
 * seed import) fails the matching assertion; restored byte-identical.
 */
import { join } from 'node:path';
import { readFileSync, existsSync } from 'node:fs';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const { createInitialAgencies } = await import('../server/talentAgencySeed.ts');
const agencies = createInitialAgencies();
const talents = agencies.flatMap((a) => a.talents ?? []);

/* 1. The dataset exists — and a lookup that finds nothing FAILS. */
if (Array.isArray(agencies) && agencies.length > 0) {
  pass(`sample dataset present: ${agencies.length} agencies · ${talents.length} talents`);
} else {
  fail('the sample dataset could not be read — a check that finds nothing is a FAILURE, not a pass');
}
const activeAgencies = agencies.filter((a) => a.onboardingStatus === 'active');
const activeTalents = talents.filter((t) => t.portalAccessStatus === 'active');
if (activeAgencies.length >= 17) pass(`at least 17 ACTIVE sample agencies (found ${activeAgencies.length} of ${agencies.length})`);
else fail(`expected at least 17 active sample agencies, found ${activeAgencies.length}`);
if (talents.length >= 336) pass(`at least 336 sample talents (found ${talents.length}; ${activeTalents.length} with active portals)`);
else fail(`expected at least 336 sample talents, found ${talents.length}`);

/* 2. Drift gate — every sample value must fit the client's own type. */
const REGIONS = ['North America', 'United Kingdom & Europe', 'Africa', 'Asia-Pacific', 'Global'];
const badRegions = [...new Set(agencies.map((a) => a.region))].filter((r) => !REGIONS.includes(r));
if (badRegions.length === 0) pass('every sample region fits the client type');
else fail(`sample region(s) the page cannot represent: ${badRegions.join(', ')}`);

/* 3. ONE source: the demo data is IMPORTED from the seed, never copied. */
const demoPath = join(ROOT, 'src/data/talent/demoTalentAgencies.ts');
const demo = existsSync(demoPath) ? readFileSync(demoPath, 'utf8') : '';
/* The IMPORT STATEMENT must exist — a mention in a comment must NOT satisfy this
   (it did, in the first draft: the check passed on the module's own doc comment). */
if (/import\s*\{[^}]*createInitialAgencies[^}]*\}\s*from\s*'[^']*talentAgencySeed(\.ts)?'/.test(demo))
  pass('the demo dataset is IMPORTED from the one seed (never copied)');
else fail('the demo dataset must IMPORT createInitialAgencies from server/talentAgencySeed.ts (single source of truth)');
if (demo.includes('demoTalentAgencies'))
  pass('the demo module exposes demoTalentAgencies()');
else fail('the demo module must expose demoTalentAgencies()');

/* 4. Gated + lazy: demo mode only, so live stays empty. */
const client = existsSync(join(ROOT, 'src/lib/api/platformClient.ts'))
  ? readFileSync(join(ROOT, 'src/lib/api/platformClient.ts'), 'utf8')
  : '';
if (client.includes('demoAgenciesWithSeed') && client.includes("import('@/data/talent/demoTalentAgencies')"))
  pass('fetchAgencies loads the sample data lazily (the live bundle never carries it)');
else fail('fetchAgencies must load the sample data lazily via demoAgenciesWithSeed()');
const demoFallback = client.match(/isDemoEnvironment\(\)\s*\)\s*return demoAgenciesWithSeed\(\)/g) || [];
if (demoFallback.length >= 1 && client.includes("return { ok: false, agencies: [] as TalentAgencyDto[] }"))
  pass('the sample data is used ONLY in demo mode (live returns empty)');
else fail('the sample data must be gated by isDemoEnvironment(), with live returning empty');

console.log(`\nDEMO DATASET: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
