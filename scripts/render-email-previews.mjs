#!/usr/bin/env node
/**
 * §EM-B4 (2026-12-15) — RENDER EVERY EMAIL INTO docs/email-previews/ (§EM-6).
 *
 *   node scripts/render-email-previews.mjs
 *
 * WHAT IT DOES. Bundles the REAL `src/lib/mail/templates.tsx` with esbuild (the same
 * pattern the executed probes use), runs `renderAllEmailPreviews()` in Node, and writes
 * each email's HTML + plain text into `docs/email-previews/`, plus an `index.html` that
 * shows them side by side for the owner's approval.
 *
 * NOTHING IS SENT. No trigger is wired. This only renders files from the templates.
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const OUT = join(ROOT, 'docs', 'email-previews');

// 1. A tiny entry that pulls in the real owner and prints JSON.
const entry = join(tmpdir(), 'render-email-previews-entry.mjs');
writeFileSync(
  entry,
  `import { renderAllEmailPreviews } from ${JSON.stringify(join(ROOT, 'src/lib/mail/templates.tsx'))};\n` +
    `(async () => {\n` +
    `  const all = await renderAllEmailPreviews();\n` +
    `  process.stdout.write(JSON.stringify(all));\n` +
    `})().catch((e) => { console.error(e); process.exit(1); });\n`,
  'utf8'
);

// 2. Bundle it as COMMONJS: react-dom is CJS, and an ESM bundle cannot require('util').
const bundle = join(tmpdir(), 'render-email-previews.bundle.cjs');
const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const res = spawnSync(
  esbuild,
  [
    entry, '--bundle', '--format=cjs', '--platform=node', '--log-level=error',
    '--alias:@=' + join(ROOT, 'src'),
    '--define:import.meta.env={}',
    '--outfile=' + bundle,
  ],
  { cwd: ROOT, encoding: 'utf8' }
);
if (res.status !== 0) {
  console.error('esbuild could not bundle the email previews:\n' + (res.stderr || '').slice(0, 800));
  process.exit(1);
}

// 3. Run it.
const run = spawnSync(process.execPath, [bundle], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
if (run.status !== 0) {
  console.error('the render run failed:\n' + (run.stderr || '').slice(0, 800));
  process.exit(1);
}

let all;
try {
  all = JSON.parse(run.stdout);
} catch (e) {
  console.error('could not parse the render output: ' + String(e) + '\n' + (run.stdout || '').slice(0, 400));
  process.exit(1);
}
if (!Array.isArray(all) || all.length === 0) {
  console.error('NO EMAILS WERE RENDERED — a check that finds nothing is a failure.');
  process.exit(1);
}

// 4. Write the files.
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const cards = [];
for (const mail of all) {
  writeFileSync(join(OUT, mail.id + '.html'), mail.html, 'utf8');
  writeFileSync(join(OUT, mail.id + '.txt'), mail.text, 'utf8');
  cards.push(
    `<section><h2>${mail.label} <code>${mail.id}</code></h2>` +
      `<p><strong>Subject:</strong> ${mail.subject}</p>` +
      `<iframe title="${mail.id}" srcdoc="${mail.html.replace(/"/g, '&quot;')}" ` +
      `style="width:100%;max-width:640px;height:640px;border:1px solid #E4E4E7;border-radius:6px"></iframe>` +
      `<details><summary>Plain text</summary><pre>${mail.text.replace(/</g, '&lt;')}</pre></details></section>`
  );
}
writeFileSync(
  join(OUT, 'index.html'),
  `<!doctype html><html><head><meta charset="utf-8"><title>Mercenta email previews</title>` +
    `<style>body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;margin:24px;color:#3F3F46}` +
    `h1{color:#000}h2{font-size:16px;margin:24px 0 6px;color:#000}pre{white-space:pre-wrap;background:#F4F4F5;padding:12px;border-radius:6px}</style>` +
    `</head><body><h1>Mercenta Partners — email previews (${all.length})</h1>` +
    `<p>Rendered from <code>src/lib/mail/templates.tsx</code>. No email was sent. Sample data is fake.</p>` +
    cards.join('\n') +
    `</body></html>`,
  'utf8'
);
console.log(`RENDERED ${all.length} email(s) into docs/email-previews/`);
for (const m of all) console.log(`  · ${m.id.padEnd(24)} ${m.subject}`);
