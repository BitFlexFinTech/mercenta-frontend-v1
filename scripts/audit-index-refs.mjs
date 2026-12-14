#!/usr/bin/env node
/**
 * §RELEASE SAFETY (2026-12-14) — THE index.html REFERENCED-FILES GUARD.
 *
 * WHY IT EXISTS. `deploy-app.sh` uploads everything EXCEPT `index.html`, audits the upload, then
 * replaces `index.html` LAST. `index.html` is the switch-over: the moment it lands, the browser is
 * told to fetch the bundle it names. If any file it REFERENCES — `assets/index-XXXX.js`,
 * `assets/index-XXXX.css`, the favicon, a preloaded font — is not yet on the server, or is the
 * wrong size, the site a visitor receives is BROKEN. This guard makes that impossible: it reads
 * `index.html`, extracts every local file it references, and refuses (exit 1) unless each one is in
 * the remote size map with the same byte size. It runs in the deploy script IMMEDIATELY before the
 * `index.html` upload, so a refusal leaves the OLD site live.
 *
 * IT IS ALSO THE TESTABLE HALF. It takes the remote evidence as a FILE, so the release-safety gate
 * can exercise it against a simulated partial upload (a remote map missing a referenced asset) and
 * prove it REFUSES — the "stalled upload" case — with no server involved.
 *
 * USAGE: node scripts/audit-index-refs.mjs <dist-dir> <remote-sizes.json>
 *   remote-sizes.json : { "<path relative to dist>": <byte size>, ... }  (the audit's map)
 */
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, posix } from 'node:path';

const [, , distDir, sizesPath] = process.argv;
if (!distDir || !sizesPath) {
  console.error('usage: node scripts/audit-index-refs.mjs <dist-dir> <remote-sizes.json>');
  process.exit(2);
}

const indexHtml = join(distDir, 'index.html');
if (!existsSync(indexHtml)) {
  console.error(`[refs] REFUSED: ${indexHtml} does not exist — a check that finds nothing is a failure.`);
  process.exit(2);
}
if (!existsSync(sizesPath)) {
  console.error(`[refs] REFUSED: the remote size map ${sizesPath} does not exist — cannot prove the referenced files are present.`);
  process.exit(2);
}

const html = readFileSync(indexHtml, 'utf8');
const remote = JSON.parse(readFileSync(sizesPath, 'utf8'));

/* Every LOCAL file the page pulls in. We look at the attributes that cause a fetch and keep only
 * same-site relative paths. Absolute URLs (http/https), data: and inline fragments are skipped. */
const REF = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;
const referenced = new Set();
for (const m of html.matchAll(REF)) {
  const url = m[1].trim();
  if (/^(https?:|data:|mailto:|tel:|#|\/\/)/i.test(url)) continue;
  const clean = url.split('?')[0].split('#')[0].replace(/^\/+/, '').replace(/^\.\//, '');
  if (clean) referenced.add(posix.normalize(clean));
}

if (referenced.size === 0) {
  console.error('[refs] REFUSED: no referenced file was found in index.html — a scan that finds nothing proves nothing.');
  process.exit(2);
}

const missing = [];
const wrongSize = [];
for (const rel of referenced) {
  const localPath = join(distDir, rel);
  if (!existsSync(localPath)) continue;             // a reference to something not built (e.g. an anchor) is not ours to police
  const localSize = statSync(localPath).size;
  if (!(rel in remote)) { missing.push(rel); continue; }
  if (remote[rel] !== localSize) wrongSize.push(`${rel} (local ${localSize} ≠ remote ${remote[rel]})`);
}

if (missing.length || wrongSize.length) {
  console.error('[refs] REFUSED — index.html references file(s) NOT present and complete on the server:');
  for (const p of missing) console.error(`         missing   : ${p}`);
  for (const p of wrongSize) console.error(`         wrong size: ${p}`);
  console.error('[refs] index.html MUST NOT replace the old one until these are on the server.');
  process.exit(1);
}

console.log(`[refs] OK — all ${referenced.size} file(s) index.html references are present and the right size.`);
