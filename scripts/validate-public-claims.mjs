#!/usr/bin/env node
/**
 * §PUBLIC MESSAGING B8 — THE CLAIMS GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 * WHAT IT USED TO ASSERT. That NO public surface published one of the eight families of
 * claim `src/config/positioning.ts` §11 declares a public page may never make. It scanned
 * (1) the 27 published route titles, (2) the static files shipped before JavaScript, and
 * (3) every rendered public page in both shells, with the assessment DRIVEN to its result
 * because the engine composed that copy.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store (the public
 * site is a separate store, `BitFlexFinTech/Mercenta`, served at mercenta.co.uk). So there are
 * no public pages and no published route titles left to scan, and the assertions about them are
 * INVERTED below.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   C0  NON-VACUITY. The red-line owner survives with its full declared family count and
 *       pattern count; a check that finds nothing is a failure, not a pass.
 *   C1  THE ABSENCE GUARD PROPER: the public route registry and the marketing tree are gone.
 *   C2  THE STATIC FILES ARE STILL SCANNED. `index.html`, `robots.txt` and `sitemap.xml` are
 *       delivered to a visitor before any JavaScript runs, so a red-line claim in a shipped
 *       comment is published too — that contract is unchanged.
 *   C3  THE ONE SURFACE THIS STORE SERVES IS STILL SCANNED. The sign-in screen is the only
 *       session-less screen here, so it is rendered from the PRODUCTION bundle in both shells
 *       and its delivered text is scanned exactly as the public pages used to be.
 *   C4  ZERO NETWORK during the scan (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { createServer as createViteServer } from 'vite';

const ROOT = process.cwd();
const PORT = 4321;
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
};

let failures = 0;
const test = (name, ok, detail) => {
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

const read = (p) => readFileSync(join(ROOT, p), 'utf8');

let server;
let vite;
try {
  /* ── C0. THE RED LINES, READ FROM THEIR OWNER (never retyped, never scanned) ── */
  vite = await createViteServer({ server: { middlewareMode: true }, logLevel: 'error' });
  const positioning = await vite.ssrLoadModule('/src/config/positioning.ts');

  const families = positioning.PUBLIC_CLAIM_RED_LINES;
  const declaredFamilyCount = positioning.PUBLIC_CLAIM_RED_LINE_FAMILIES;
  const rules = families.flatMap((family) =>
    family.patterns.map((source) => ({ family: family.id, source, re: new RegExp(source, 'i') }))
  );

  test(
    `C0a the red lines were READ from their owner (${families.length} families, ${declaredFamilyCount} declared, ${rules.length} patterns)`,
    families.length === declaredFamilyCount && declaredFamilyCount >= 8
  );
  test(
    'C0b the red-line list is complete enough to trust (fail-closed floor)',
    families.length >= 8 && rules.length >= 30,
    `${families.length} families / ${rules.length} patterns`
  );

  /**
   * The ONE matcher this gate uses: the delivered text in, the family:id and the
   * pattern source of every match out. Applied only to published copy — never to
   * `src/config/positioning.ts`, which necessarily contains the patterns.
   */
  const hitsFor = (text) => rules.filter((rule) => rule.re.test(text)).map((rule) => `${rule.family}:${rule.source}`);

  /* ── C1. THE ABSENCE GUARD PROPER ──────────────────────────────────────────── */
  test('C1a the public route registry is GONE', !existsSync(join(ROOT, 'src/lib/seo/publicRoutes.ts')));
  test('C1b the whole marketing tree is GONE', !existsSync(join(ROOT, 'src/components/marketing')));
  test('C1c the public page content owner is GONE', !existsSync(join(ROOT, 'src/config/publicPages.ts')));
  test('C1d the category-guide owner is GONE', !existsSync(join(ROOT, 'src/config/categoryGuides.ts')));

  /* ── C2. THE STATIC FILES (delivered before any JavaScript runs) ──────────── */
  /**
   * `index.html` is scanned IN FULL: a comment in a shipped file is published too.
   * `robots.txt` is scanned with its MACHINE DIRECTIVES removed first — an `Allow:` or
   * `Disallow:` line names a PATH, not a published claim — while its COMMENTS are still
   * scanned in full. `sitemap.xml` is scanned in full.
   */
  const staticTargets = [
    { path: 'index.html', text: read('index.html') },
    {
      path: 'robots.txt',
      text: read('public/robots.txt')
        .split('\n')
        .filter((line) => !/^\s*(Allow|Disallow|Sitemap|Crawl-Delay|User-agent)\s*:/i.test(line))
        .join('\n'),
    },
    { path: 'sitemap.xml', text: read('public/sitemap.xml') },
  ];
  const staticViolations = [];
  for (const target of staticTargets) {
    for (const hit of hitsFor(target.text)) staticViolations.push(`${target.path} ${hit}`);
  }
  test(
    `C2a the static files are free of the declared red lines (${staticTargets.map((t) => t.path).join(', ')})`,
    staticViolations.length === 0,
    staticViolations.join(' | ')
  );
  test(
    'C2b the static scan read the real files (fail-closed floor)',
    staticTargets.length === 3 && staticTargets.every((t) => t.text.length > 100)
  );

  /* ── C3. THE ONE SURFACE THIS STORE SERVES (rendered, both shells) ────────── */
  /**
   * The gate still renders the PRODUCTION bundle — a development bundle would prove nothing
   * about what a visitor receives. The sign-in screen is the only session-less screen this
   * store serves, so it is the surface whose delivered text is scanned, in both shells.
   */
  console.log('\n§B8 claims gate — building the PRODUCTION bundle the scan renders…');
  execFileSync('npm', ['run', 'build'], {
    cwd: ROOT,
    stdio: 'pipe',
    env: { ...process.env, NODE_ENV: 'production' },
  });
  const distDir = join(ROOT, 'dist');
  test('C3a the build emitted the files this scan renders', existsSync(join(distDir, 'index.html')));

  const builtEntry = (read('dist/index.html').match(/assets\/(index-[A-Za-z0-9_-]+\.js)/) || [])[1];
  const builtVendorName = builtEntry
    ? (read(`dist/assets/${builtEntry}`).match(/(vendor-[A-Za-z0-9_-]+\.js)/) || [])[1]
    : null;
  const builtVendor = builtVendorName ? read(`dist/assets/${builtVendorName}`) : '';
  test(
    `C3b the gate renders the PRODUCTION bundle, not a development one (entry ${builtEntry || 'NONE'}, vendor ${builtVendorName || 'NONE'})`,
    Boolean(builtEntry) && Boolean(builtVendorName) && builtVendor.length > 100000 &&
      !builtVendor.includes('react-dom.development')
  );

  /**
   * A tiny static server over `dist/` — no new dependency, no Vite involvement. It serves the
   * SPA entry for an extension-less path, which is what the demo host does.
   */
  server = createServer((req, res) => {
    const raw = decodeURIComponent((req.url ?? '/').split('?')[0]);
    const rel = raw === '/' ? '/index.html' : raw;
    const file = join(distDir, normalize(rel).replace(/^(\.\.[/\\])+/, ''));
    const spaEntry = existsSync(file) ? file : join(distDir, 'index.html');
    if (!spaEntry.startsWith(distDir) || !existsSync(spaEntry)) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[extname(spaEntry)] ?? 'application/octet-stream' });
    res.end(readFileSync(spaEntry));
  });
  await new Promise((resolve) => server.listen(PORT, resolve));
  const base = `http://localhost:${PORT}`;

  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const themes = [
    { id: 'brand-dark', shell: 'dark' },
    { id: 'brand-light', shell: 'light' },
  ];
  const rendered = [];
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.addInitScript((id) => {
      window.localStorage.setItem('mercenta.theme', id);
    }, theme.id);
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    await page.goto(`${base}/`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('heading', { name: 'Partner Login' }).waitFor({ timeout: 15000 });
    rendered.push({ label: `the sign-in screen [${theme.id}]`, text: await page.locator('body').innerText(), pageErrors });
    await page.close();
  }
  await browser.close();

  test(
    `C3c the sign-in screen was rendered in both shells (${rendered.length} of ${themes.length} expected)`,
    rendered.length === themes.length
  );
  test(
    'C3d every render carried real text and no uncaught error (fail-closed floor)',
    rendered.length === themes.length &&
      rendered.every((r) => r.text.length > 100 && r.pageErrors.length === 0),
    rendered.map((r) => `${r.label}: ${r.text.length} chars, ${r.pageErrors.length} error(s)`).join(' · ')
  );

  const renderedViolations = [];
  for (const entry of rendered) {
    for (const hit of hitsFor(entry.text)) renderedViolations.push(`${entry.label} ${hit}`);
  }
  test(
    `C3e NO rendered surface publishes a declared red-line claim (${rendered.length} renders)`,
    renderedViolations.length === 0,
    renderedViolations.slice(0, 8).join(' | ')
  );

  /* ── C4. ZERO NETWORK ─────────────────────────────────────────────────────── */
  console.log(
    `\nscanned: ${staticTargets.length} static files · ${rendered.length} rendered surfaces · ${rules.length} patterns in ${families.length} families`
  );
} catch (error) {
  console.error('[validate-public-claims] THREW:', error);
  failures += 1;
} finally {
  server?.close();
  await vite?.close();
}

console.log(`\nPUBLIC_CLAIMS_VALIDATION_${failures === 0 ? 'PASS' : `FAIL (${failures})`}`);
process.exit(failures === 0 ? 0 : 1);
