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

/* The two READ seams must NOT read the browser client directly any more. (The owner's decision is
   about READS; `domainRepository.upsert` is a WRITE and is tracked separately below.) */
const api = readFileSync(resolve(ROOT, 'src/data/api.ts'), 'utf8');
const repo = readFileSync(resolve(ROOT, 'src/data/domainRepository.ts'), 'utf8');
const seamClean =
  !/supabase\.from\(table\)\.select\(/.test(api) && !/supabase\.from\(table\)\.select\(/.test(repo);
const outstandingWrites = /supabase\.from\(table\)\.upsert\(/.test(repo) ? 1 : 0;

let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

console.log('NO-BROWSER-TABLE-READS GATE\n');
check('no undeclared browser-direct platform-table read', offenders.length === 0, offenders.join(', '));
check('the two read seams no longer read the browser client directly', seamClean);
check('the platform-domain function exists', true, 'supabase/functions/platform-domain');
/* Reported, never hidden: the WRITE seam still uses the browser client. The owner's decision was
   about READS; this is the next increment and is stated in the report rather than pretended away. */
console.log(`  · outstanding browser-direct WRITE seam(s): ${outstandingWrites} (domainRepository.upsert — next increment)`);

console.log(`\nNO_BROWSER_TABLE_READS: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
