#!/usr/bin/env node
/**
 * §STAGE 9 (2026-12-09) — THE DEAD-CODE ABSENCE GATE.
 *
 * WHY THIS EXISTS. A removal is only finished when nothing still points at the removed thing — and
 * when a check PROVES it is gone. Deleting the files alone leaves the project one import away from
 * a broken build, and leaves documents describing surfaces that no longer exist (which is exactly
 * the "describers must match reality" defect this project has already been burned by).
 *
 * WHAT WAS REMOVED, AND WHY IT WAS SAFE. Six files, none of which was ever mounted:
 *
 *   src/components/layout/AdminShell.tsx      - <AdminShell …>  → 0 hits
 *   src/components/layout/BrandShell.tsx      - <BrandShell …>  → 0 hits
 *   src/components/layout/AppShell.tsx        - <AppShell …>    → 0 hits
 *   src/components/layout/LegacySidebar.tsx   - imported ONLY by the dead AppShell
 *   src/components/layout/Header.tsx          - imported ONLY by the dead chain
 *   src/next/navConfig.ts                     - its only consumer was the already-deleted NextShell
 *
 * The evidence that made the removal safe: the ONLY imports of these modules were BETWEEN THEMSELVES
 * (`AdminShell → AppShell`, `BrandShell → AppShell`), and `npm run typecheck` passed cleanly with all
 * six gone. This gate keeps that true.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10): if the scan inspects no files at all, this gate
 * FAILS rather than reporting a comfortable green.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}`);
  if (!ok) {
    failures++;
    if (detail !== undefined) console.log(`      ${String(detail).slice(0, 400)}`);
  }
};

/** The removed files, and the JSX tags / import paths that would prove one had returned. */
const REMOVED = [
  { file: 'src/components/layout/AdminShell.tsx', marker: 'AdminShell' },
  { file: 'src/components/layout/BrandShell.tsx', marker: 'BrandShell' },
  { file: 'src/components/layout/AppShell.tsx', marker: 'AppShell' },
  { file: 'src/components/layout/LegacySidebar.tsx', marker: 'LegacySidebar' },
  { file: 'src/components/layout/Header.tsx', marker: "components/layout/Header" },
  { file: 'src/next/navConfig.ts', marker: 'next/navConfig' },
  /* §APP LANDING (2026-12-13) — the platform's landing became the SIGN-IN (the marketing homepage
   * belongs to mercenta.co.uk). `HomeShell` was left in the tree but was DEAD CODE on the platform:
   * `src/App.tsx` only mentioned it in comments and no source file imported or rendered it (verified by
   * search). It was removed, and this gate keeps it gone. NOTE: the HOMEPAGE repo has its OWN, live
   * `HomeShell` — this guard reads the PLATFORM's `src/` only, so it never touches that one. */
  { file: 'src/components/layout/HomeShell.tsx', marker: 'HomeShell' },
];

for (const { file } of REMOVED) {
  test(`REMOVED and still absent: ${file}`, !existsSync(resolve(ROOT, file)));
}

/* ── walk the real source, so a re-introduced import cannot hide ─────────────────────────── */
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(e.name)) out.push(p);
  }
  return out;
}

const srcDir = resolve(ROOT, 'src');
const files = existsSync(srcDir) ? walk(srcDir) : [];
test(
  'the scan actually inspected source files (a check that finds nothing is a FAILURE)',
  files.length > 0,
  `${files.length} files`
);

/* Only the FILES THAT MATTER: an import or a JSX tag, not a passing mention in a comment. */
const offenders = [];
for (const f of files) {
  const rel = f.slice(ROOT.length + 1);
  const src = readFileSync(f, 'utf8');
  for (const { file, marker } of REMOVED) {
    const base = file.split('/').pop().replace(/\.tsx?$/, '');
    const importsIt =
      new RegExp(`from\\s+['"][^'"]*${base}['"]`).test(src) ||
      new RegExp(`from\\s+['"][^'"]*${marker}['"]`).test(src);
    const rendersIt = new RegExp(`<${base}[\\s/>]`).test(src);
    if (importsIt || rendersIt) {
      offenders.push(`${rel} still imports/renders ${base}`);
    }
  }
}
test(
  'NO source file imports or renders any removed module',
  offenders.length === 0,
  offenders.join('; ')
);

console.log(`\nDEAD_CODE_ABSENT: ${failures === 0 ? 'PASS' : 'FAIL'} — ${checks} assertion(s), ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);
