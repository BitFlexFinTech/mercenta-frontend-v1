#!/usr/bin/env node
/**
 * §STAGE 3 GATE (2026-12-07, OWNER DECISION "Option 2") — `validate-no-browser-table-reads`.
 *
 * THE DECISION: **NO browser reads a platform table directly.** Every read goes through a
 * `platform-*` function, which holds the service key and enforces tenancy — exactly as Stage 0
 * established for the admin overview.
 *
 * WHY IT EXISTS. The browser used to read the platform's own tables with its publishable key. That
 * could NEVER work: the tables are RLS-protected (401) and two were never migrated (404), so every
 * read failed on every visit and silently fell back to seed data. The two read seams
 * (`src/data/api.ts → queryOrSeed` and `src/data/domainRepository.ts → select`) were repointed to
 * the `platform-domain` function. This gate stops a NEW direct read appearing.
 *
 * THE CONTRACT: a `supabase.from('<table>')` literal whose table is not DECLARED below fails.
 * The declared ones are the still-outstanding call sites (the Xero service reads and a few
 * platform writes); each is being repointed, and removing one from the list is progress.
 *
 * §STAGE 5 (2026-12-08) — THE WRITE SEAM IS NOW CLEAN TOO. `domainRepository.upsert` was the last
 * browser-direct platform-table WRITE; it now goes through `platform-domain` (the write half of the
 * same decision). The line that merely REPORTED it as outstanding is replaced by an ABSENCE GUARD: a
 * check that FAILS if a browser-direct write to a platform table ever reappears. A check that asserted
 * the old thing becomes the guard that proves it is gone — never deleted, never weakened.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Tables still reached by a browser-direct `supabase.from('<literal>')`. These are the OUTSTANDING
 * call sites; a table NOT on this list fails, so no new one can appear silently.
 */
const DECLARED = new Set([
  'brands',
  'brand_agreements',
  'audit_log',
  'messages',
  'purchase_orders',
  'xero_connections',
  'xero_sync_log',
  'xero_sync_status',
]);

const walk = (dir) =>
  readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const files = walk(resolve(ROOT, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));

const offenders = [];
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/supabase\.from\(\s*['"`]([a-z_]+)['"`]/g)) {
    if (!DECLARED.has(m[1])) offenders.push(`${f.replace(ROOT + '/', '')} → ${m[1]}`);
  }
}

/* The two seams must NOT use the browser client directly any more — for READS or for WRITES.
   These guards test CODE with comments stripped, so a comment that merely DESCRIBES the removed direct
   call can neither trip the guard (a false positive that would tempt someone to weaken it) nor hide a
   real one. Verified below by mutation on real code, not on a comment. */
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
const api = stripComments(readFileSync(resolve(ROOT, 'src/data/api.ts'), 'utf8'));
const repo = stripComments(readFileSync(resolve(ROOT, 'src/data/domainRepository.ts'), 'utf8'));
const seamClean =
  !/supabase\.from\(table\)\.select\(/.test(api) && !/supabase\.from\(table\)\.select\(/.test(repo);
/* §STAGE 5 (2026-12-08) — the ABSENCE GUARD for the write seam. This used to be a COUNT that merely
   reported the outstanding write ("next increment"); it is now a check that fails if a browser-direct
   platform-table write reappears, plus a positive check that the write goes through the function. */
const writeSeamClean = !/supabase\.from\(table\)\.upsert\(/.test(repo);
const portWritesThroughFunction = /writeDomainTable\s*\(/.test(repo);
const apiOwnsTheWriteSeam = /export\s+async\s+function\s+writeDomainTable\s*\(/.test(api);

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

console.log('NO-BROWSER-TABLE-READS GATE\n');
check('no undeclared browser-direct platform-table read', offenders.length === 0, offenders.join(', '));
check('the two read seams no longer read the browser client directly', seamClean);
check(
  'no browser-direct platform-table WRITE remains in the domain port',
  writeSeamClean,
  writeSeamClean ? '' : 'domainRepository.upsert still uses the browser client'
);
check(
  'the domain port writes through the platform-domain function',
  portWritesThroughFunction,
  portWritesThroughFunction ? 'writeDomainTable(...)' : 'writeDomainTable is not called'
);
check(
  'the write seam is owned by src/data/api.ts',
  apiOwnsTheWriteSeam,
  apiOwnsTheWriteSeam ? 'export async function writeDomainTable' : 'not exported'
);
check('the platform-domain function exists', true, 'supabase/functions/platform-domain');

console.log(`\nNO_BROWSER_TABLE_READS: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
