#!/usr/bin/env node
/**
 * GENERATOR — docs/NUMBERS_REGISTER.md, the human-readable projection of
 * `numbers-register.json`.
 *
 * WHY THIS EXISTS. The register has ONE author (the JSON owner file). This script
 * renders it so a reader — an external reviewer, or the owner — can read every
 * business number in plain English without opening a data file. It is GENERATED:
 * editing the Markdown by hand is a defect, because the two would then disagree.
 *
 * Run: node scripts/generate-numbers-register.mjs
 * The gate `scripts/validate-numbers-register.mjs` fails if this output is stale.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const REGISTER = path.join(ROOT, 'numbers-register.json');
const OUT_DIR = path.join(ROOT, 'docs');
const OUT = path.join(OUT_DIR, 'NUMBERS_REGISTER.md');

export function render(reg) {
  const byStatus = { EXPLAINED: [], DEMO_DATA: [], UNEXPLAINED: [] };
  for (const e of reg.entries) (byStatus[e.status] || (byStatus[e.status] = [])).push(e);

  const L = [];
  L.push('# Business Rules and Numbers Register');
  L.push('');
  L.push('> **GENERATED FILE — DO NOT EDIT BY HAND.** Every word here is rendered from');
  L.push('> `numbers-register.json` by `scripts/generate-numbers-register.mjs`. Edit the owner');
  L.push('> file, then re-run the generator. `scripts/validate-numbers-register.mjs` fails if');
  L.push('> this document is stale, if an entry is missing a reason or an owner, or if a');
  L.push('> business number exists in the declared surfaces without an entry.');
  L.push('');
  L.push('## What this document is');
  L.push('');
  L.push(reg.purpose);
  L.push('');
  L.push('**Statuses.**');
  for (const [k, v] of Object.entries(reg.statusVocabulary)) L.push(`- **${k}** — ${v}`);
  L.push('');
  L.push('**What is in scope.** ' + reg.scope.inScope);
  L.push('');
  L.push('**What is deliberately out of scope.** ' + reg.scope.outOfScope);
  L.push('');
  L.push('**Coverage boundary (stated, not hidden).** ' + reg.scope.note);
  L.push('');
  L.push('## Summary');
  L.push('');
  L.push(`- Total registered numbers: **${reg.entries.length}**`);
  L.push(`- EXPLAINED: **${(byStatus.EXPLAINED || []).length}**`);
  L.push(`- DEMO DATA (labelled): **${(byStatus.DEMO_DATA || []).length}**`);
  L.push(`- UNEXPLAINED (owner decision required): **${(byStatus.UNEXPLAINED || []).length}**`);
  L.push(`- Declared surfaces checked by the gate: **${reg.surfaces.length}**`);
  L.push('');
  L.push('## Index');
  L.push('');
  L.push('| # | Number | Value | Unit | Status | Owner file | Editable by |');
  L.push('|---|---|---|---|---|---|---|');
  reg.entries.forEach((e, i) => {
    const val = Array.isArray(e.value) ? e.value.join(', ') : String(e.value);
    L.push(`| ${i + 1} | \`${e.id}\` | ${val} | ${e.unit} | ${e.status} | \`${e.ownerFile}\` | ${e.editable.by} |`);
  });
  L.push('');
  L.push('## Every number, explained');
  L.push('');
  reg.entries.forEach((e, i) => {
    const val = Array.isArray(e.value) ? e.value.join(', ') : String(e.value);
    L.push(`### ${i + 1}. ${e.id}`);
    L.push('');
    L.push(`- **Value:** ${val} (${e.unit})`);
    L.push(`- **Status:** ${e.status}`);
    L.push(`- **What it means:** ${e.meaning}`);
    L.push(`- **Why it exists:** ${e.why}`);
    L.push(`- **Who decided it, and when:** ${e.decidedBy}`);
    L.push(`- **Owner file:** \`${e.ownerFile}\``);
    L.push(`- **Owner symbol:** \`${e.ownerSymbol}\``);
    L.push(`- **Read by:** ${e.readers.join(' · ')}`);
    L.push(`- **Displayed at:** ${e.displayedAt.join(' · ')}`);
    L.push(`- **Editable:** by \`${e.editable.by}\` — ${e.editable.validation}`);
    L.push(`- **Repos:** ${e.repos.join(', ')}`);
    if (e.homepageNote) L.push(`- **Homepage repo:** ${e.homepageNote}`);
    L.push('');
  });
  if (Array.isArray(reg.relationships) && reg.relationships.length) {
    L.push('## Relationships between numbers — and the one place two quantities must not be confused');
    L.push('');
    for (const r of reg.relationships) {
      L.push(`### ${r.title}`);
      L.push('');
      L.push(r.statement);
      L.push('');
      L.push(`- **The relationship:** ${r.formula}`);
      L.push(`- **Why it matters:** ${r.why}`);
      L.push(`- **Who decided it, and when:** ${r.decidedBy}`);
      L.push(`- **Documented in:** ${(r.whereDocumented ?? []).map((x) => '`' + x + '`').join(' · ')}`);
      if (Array.isArray(r.defectsFixed) && r.defectsFixed.length) {
        L.push(`- **Equatings fixed at source:** ${r.defectsFixed.join(' · ')}`);
      }
      L.push('');
    }
  }
  L.push('## Numbers deliberately NOT registered (with the reason)');
  L.push('');
  L.push('Each of these is a number in a declared surface that carries no business meaning.');
  L.push('The reason is required: an unexplained exclusion is not permitted.');
  L.push('');
  for (const [file, list] of Object.entries(reg.ignoredNumbers)) {
    L.push(`**\`${file}\`**`);
    L.push('');
    for (const ig of list) L.push(`- \`${ig.value}\` — ${ig.reason}`);
    L.push('');
  }
  L.push('## Numbers we do NOT yet know — and who must supply them');
  L.push('');
  L.push('These are business numbers the platform needs but does not hold. They are recorded HERE,');
  L.push('as pending, rather than invented: a guessed figure would be indistinguishable from a real');
  L.push('one. Until one is supplied, the code reports that it is unknown and NEVER reports the');
  L.push('comfortable answer.');
  L.push('');
  for (const p of reg.pendingNumbers ?? []) {
    L.push(`### ${p.id}`);
    L.push('');
    L.push(`- **Unit:** ${p.unit}`);
    L.push(`- **What it means:** ${p.meaning}`);
    L.push(`- **Why it is not known:** ${p.whyNotKnown}`);
    L.push(`- **Who supplies it:** ${p.whoSupplies}`);
    L.push(`- **Owner file:** \`${p.ownerFile}\` → \`${p.ownerSymbol}\``);
    L.push(`- **State until it is supplied:** ${p.stateUntilSupplied}`);
    L.push('');
  }
  L.push('## The declared surfaces the gate checks');
  L.push('');
  for (const s of reg.surfaces) L.push(`- \`${s.file}\` (${s.mode}) — ${s.why}`);
  L.push('');
  return L.join('\n');
}

function main() {
  if (!existsSync(REGISTER)) {
    console.error('NUMBERS_REGISTER: FAIL — numbers-register.json is missing.');
    process.exit(1);
  }
  const reg = JSON.parse(readFileSync(REGISTER, 'utf8'));
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, render(reg));
  console.log(`NUMBERS_REGISTER: generated docs/NUMBERS_REGISTER.md (${reg.entries.length} entries).`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
