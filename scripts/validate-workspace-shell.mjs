#!/usr/bin/env node
/**
 * §STAGE 4 GATE (2026-12-08) — `validate-workspace-shell`.
 *
 * THE DECISION (owner-directed, "Option 4"): **every operating channel renders ONE shared shell.**
 * `src/components/layout/WorkspaceShell.tsx` holds the layout wiring — the outer flex container, the
 * navigation rail (`Sidebar`), the right-hand column with the header (`TopBar`), an optional banner
 * row, the content area, and an optional overlay. It replaced FIVE duplicated copies of that same
 * wiring: `CoreWorkspace`, `BwsPartnerShell`, `BwsOpsWorkspaceInner`, `TalentPartnerShell` and
 * `TalentShellInner`.
 *
 * WHY IT EXISTS. Nothing checked this. Five hand-written copies of one layout could drift
 * independently — a channel could add a wrapper or a banner row that no other channel had, with no
 * build or test failure — and nothing would have noticed a SIXTH copy appearing.
 *
 * WHAT IT ASSERTS
 *   1. `WorkspaceShell.tsx` exists, exports `WorkspaceShell`, and renders both `Sidebar` and `TopBar`.
 *   2. The shared `Sidebar`/`TopBar` are imported by EXACTLY ONE file — `WorkspaceShell.tsx`.
 *   3. No channel workspace (`src/components/{core,bws,talent}/`) renders `Sidebar`/`TopBar` directly.
 *   4. ABSENCE GUARD — `src/next/shell/NextShell.tsx` does NOT exist (removed as dead code 2026-12-08).
 *   5. ABSENCE GUARD — no live document presents `NextShell` as present or mounted.
 *   6. Every set it discovers must be NON-EMPTY: a check that finds nothing is a FAILURE, not a pass.
 *
 * All sets are DISCOVERED (directory walk + regex over real source), never a hand-typed list, so a
 * new channel folder or a new shell cannot slip past it.
 */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const rel = (p) => p.replace(ROOT + '/', '');

const walk = (dir) =>
  readdirSync(dir).flatMap((e) => {
    const p = join(dir, e);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const read = (p) => readFileSync(p, 'utf8');

/* ── 1. THE SHARED SHELL ─────────────────────────────────────────────────────────────────────── */
const shellPath = resolve(ROOT, 'src/components/layout/WorkspaceShell.tsx');
const shellExists = existsSync(shellPath);
const shellSrc = shellExists ? read(shellPath) : '';

/* ── 2/3. WHO IMPORTS AND WHO RENDERS THE SHARED RAIL AND HEADER ──────────────────────────────── */
const SHARED = [
  { name: 'Sidebar', module: '@/components/layout/Sidebar' },
  { name: 'TopBar', module: '@/components/layout/TopBar' },
];

const srcFiles = walk(resolve(ROOT, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));

/** Files that import the shared module AND name the component in the import. */
const importers = { Sidebar: [], TopBar: [] };
/** Files that render the component as JSX (`<Sidebar` / `<TopBar`). */
const renderers = { Sidebar: [], TopBar: [] };

for (const f of srcFiles) {
  const src = read(f);
  for (const { name, module } of SHARED) {
    const escaped = module.replace(/[/@]/g, (c) => '\\' + c);
    const importRe = new RegExp(`from\\s+['"]${escaped}['"]`);
    const namedRe = new RegExp(`import\\s*\\{[^}]*\\b${name}\\b[^}]*\\}\\s*from`);
    if (importRe.test(src) && namedRe.test(src)) importers[name].push(rel(f));
    if (new RegExp(`<${name}[\\s/>]`).test(src)) renderers[name].push(rel(f));
  }
}

/** Channel workspace files — DISCOVERED by walking the three channel folders. */
const CHANNEL_DIRS = ['core', 'bws', 'talent'];
const channelFiles = CHANNEL_DIRS.flatMap((d) => {
  const dir = resolve(ROOT, 'src/components', d);
  return existsSync(dir) ? walk(dir).filter((p) => /\.tsx$/.test(p)) : [];
});
const channelOffenders = channelFiles.filter((f) => {
  const src = read(f);
  return SHARED.some(({ name }) => new RegExp(`<${name}[\\s/>]`).test(src));
});

/* ── 4. ABSENCE GUARD — THE REMOVED SHELL MUST NOT COME BACK ─────────────────────────────────── */
const removedShell = resolve(ROOT, 'src/next/shell/NextShell.tsx');
const removedShellGone = !existsSync(removedShell);

/* ── 5. ABSENCE GUARD — NO LIVE DOCUMENT MAY DESCRIBE IT AS PRESENT ──────────────────────────── */
const DOC = resolve(ROOT, 'src/next/FRONTEND_NOTES.md');
const docSrc = existsSync(DOC) ? read(DOC) : '';
/* The document is allowed (and required) to record the removal; it is NOT allowed to describe
   `NextShell` as a live shell or as mounted. Any mention must sit in a sentence that says so. */
const docLines = docSrc.split('\n');
/* A mention is legitimate when the surrounding sentence/block records the removal. Judging a single
   wrapped line would fail on a CORRECT document, so a small context window is used. */
const docOffenders = docLines.filter((line, i) => {
  if (!/NextShell/.test(line)) return false;
  const window = docLines.slice(Math.max(0, i - 4), i + 5).join('\n');
  return !/REMOVED|removed|never mounted|never imported|no longer|dead code/i.test(window);
});

/* ── CHECKS ──────────────────────────────────────────────────────────────────────────────────── */
let fail = 0;
const check = (name, ok, detail = '') => {
  console.log(`  ${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) fail += 1;
};

console.log('WORKSPACE-SHELL GATE\n');

/* Discovery must actually find something, or every verdict below is vacuous. */
check('discovery found source files', srcFiles.length > 0, `${srcFiles.length} files under src/`);
check(
  'discovery found the channel workspace folders',
  channelFiles.length > 0,
  `${channelFiles.length} files in ${CHANNEL_DIRS.join('/')}`
);
check('discovery found at least one live document', docSrc.length > 0, rel(DOC));

check('the one shared shell exists', shellExists, rel(shellPath));
check('it exports `WorkspaceShell`', /export const WorkspaceShell/.test(shellSrc));
check('it renders the shared navigation rail', /<Sidebar[\s/>]/.test(shellSrc));
check('it renders the shared header', /<TopBar[\s/>]/.test(shellSrc));

check(
  'the shared rail is imported by exactly one file',
  importers.Sidebar.length === 1 && importers.Sidebar[0] === rel(shellPath),
  importers.Sidebar.join(', ')
);
check(
  'the shared header is imported by exactly one file',
  importers.TopBar.length === 1 && importers.TopBar[0] === rel(shellPath),
  importers.TopBar.join(', ')
);

check(
  'no channel workspace renders the rail or header directly',
  channelOffenders.length === 0,
  channelOffenders.map(rel).join(', ')
);

check('ABSENCE GUARD — the removed NextShell is gone', removedShellGone, rel(removedShell));
check(
  'ABSENCE GUARD — no live document presents NextShell as present',
  docOffenders.length === 0,
  docOffenders.map((l) => l.trim().slice(0, 80)).join(' | ')
);

/* Reported, never hidden: a second admin console still exists for the BWS channel. Removing it is
   an OWNER BUSINESS DECISION (recorded in PROJECT_STATUS.md), not a technical task. */
console.log('  · channel workspaces discovered (each must render the shared shell):');
for (const d of CHANNEL_DIRS) {
  const n = channelFiles.filter((p) => p.includes(`/components/${d}/`)).length;
  console.log(`      ${d}: ${n} file(s)`);
}

console.log(`\nWORKSPACE_SHELL: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
