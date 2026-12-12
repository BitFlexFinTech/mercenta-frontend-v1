#!/usr/bin/env node
/**
 * §R8-M3 — GATE: A BRAND CAN UPLOAD AN IMAGE, AND NOTHING CAN BE STORED WITHOUT EVERY CHECK PASSING.
 *
 * WHY THIS EXISTS. The platform had NO image upload path at all — only a READ proxy
 * (`platform-cdn-img`). This gate protects the write path built to close that gap, and it exists
 * because the failure modes here are silent: an upload that "succeeds" locally while nothing was
 * stored, or a caller writing into ANOTHER brand's prefix, would never fail a typecheck or a build.
 *
 * WHAT IT CHECKS.
 *   A. EXECUTED (esbuild + node): the REAL `src/lib/media/imageStore.ts` is bundled and RUN. Every
 *      fail-closed rule is MEASURED — a non-image type, an empty file, an oversize file and a
 *      missing SKU are EACH refused, and with no platform back-end on this address an otherwise
 *      valid image returns `mode: 'unavailable'` with NO url (it never invents a success).
 *   B. DISCOVERED: the ONE owner exists and is the only thing that posts to `platform-media`; the
 *      BROWSER never writes Storage directly; the `platform-media` function verifies its own
 *      signature, requires a tenant, caps type and size, and files the object under the tenant's
 *      OWN prefix; the catalog view calls the owner and stores what it returns; and the function is
 *      declared in the deploy manifest.
 *
 * RULE 10 §5 — A CHECK THAT FINDS NOTHING IS A FAILURE. If a file this gate must read is absent,
 * it exits NON-ZERO rather than reporting a comfortable green.
 *
 * PROVE IT CAN FAIL: delete the size cap from `validateImageFile` (the executed probe must FAIL), or
 * remove `verifyToken` from the function (a discovered check must FAIL). Restore byte-identical.
 */
import { readFileSync, writeFileSync, mkdtempSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
/** The homepage repo holds the Supabase functions; the platform holds the client. Both are read. */
const HOMEPAGE = join(ROOT, '..', '1. Mercenta');

let failures = 0;
const fail = (m) => { failures++; console.log('  \u2717 ' + m); };
const pass = (m) => console.log('  \u2713 ' + m);
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const readHome = (p) => readFileSync(join(HOMEPAGE, p), 'utf8');
const exists = (p) => existsSync(join(ROOT, p));
const existsHome = (p) => existsSync(join(HOMEPAGE, p));

const MEDIA = 'src/lib/media/imageStore.ts';
const VIEW = 'src/next/screens/brand/BrandCatalogView.tsx';
const SCREEN = 'src/next/screens/brand/BrandCatalogScreen.tsx';
const FUNCTION = 'supabase/functions/platform-media/index.ts';
const DEPLOY = 'supabase/functions/DEPLOY.md';

console.log('IMAGE UPLOAD (R8-M3) — ONE OWNER, FAIL-CLOSED, AND A REAL STORE\n');

/* ---------- RULE 10 §5 — a check that finds nothing is a FAILURE ---------- */
const missing = [MEDIA, VIEW, SCREEN].filter((f) => !exists(f));
const missingHome = [FUNCTION, DEPLOY].filter((f) => !existsHome(f));
if (missing.length || missingHome.length) {
  fail(
    'a file this gate must read is ABSENT — a check that finds nothing is a FAILURE: ' +
      [...missing, ...missingHome.map((f) => `homepage:${f}`)].join(', ')
  );
  console.log('\nIMAGE_UPLOAD_FAIL');
  process.exit(1);
}

/* ---------- A. THE BEHAVIOUR, EXECUTED ---------- */
console.log('A. THE REAL OWNER IS BUNDLED AND RUN (esbuild + node)');
const probeDir = mkdtempSync(join(tmpdir(), 'r8m3-'));
const probe = `
const media = await import(${JSON.stringify(join(ROOT, MEDIA))});

let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('    PROBE FAIL: ' + m); } };
const file = (type, size) => ({ type, size });

/* EVERY FAIL-CLOSED RULE, MEASURED. */
const badType = await media.storeProductImage(file('application/pdf', 1000), { tenantId: 'brand-x', sku: 'SKU1' });
ok(badType.ok === false && badType.mode === 'refused' && /IMAGE_TYPE_NOT_ALLOWED/.test(badType.error || ''),
   'a non-image type is REFUSED');
ok(!badType.url, 'a refused upload carries NO url');

const empty = await media.storeProductImage(file('image/png', 0), { tenantId: 'brand-x', sku: 'SKU1' });
ok(empty.ok === false && /IMAGE_EMPTY/.test(empty.error || ''), 'an empty file is REFUSED');

const huge = await media.storeProductImage(file('image/png', media.MAX_IMAGE_BYTES + 1), { tenantId: 'brand-x', sku: 'SKU1' });
ok(huge.ok === false && /IMAGE_TOO_LARGE/.test(huge.error || ''), 'an oversize file is REFUSED');
ok(media.validateImageFile(file('image/png', media.MAX_IMAGE_BYTES)) === null, 'a file AT the cap passes the local rule');

const noSku = await media.storeProductImage(file('image/png', 1000), { tenantId: 'brand-x', sku: '   ' });
ok(noSku.ok === false && /IMAGE_TENANT_AND_SKU_REQUIRED/.test(noSku.error || ''), 'a missing SKU is REFUSED');

const noTenant = await media.storeProductImage(file('image/png', 1000), { tenantId: '', sku: 'SKU1' });
ok(noTenant.ok === false, 'a missing tenant is REFUSED');

/* THE HONEST UNAVAILABLE PATH — a valid image with no platform back-end must NOT invent a URL. */
const noBase = await media.storeProductImage(file('image/png', 1000), { tenantId: 'brand-x', sku: 'SKU1' });
ok(noBase.ok === false && noBase.mode === 'unavailable', 'with no back-end the upload reports UNAVAILABLE');
ok(!noBase.url, 'an unavailable upload invents NO url (never a fake success)');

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
  /* `src/lib/supabase.ts` reads `import.meta.env` at module scope (Vite inlines it); node has none,
     so it is defined as an EMPTY object here — which is exactly the "no back-end" case the probe
     asserts, and it keeps the probe off the network entirely. */
  '--define:import.meta.env={}',
  '--outfile=' + join(probeDir, 'probe.bundle.mjs'),
], { cwd: ROOT, encoding: 'utf8' });
if (bundle.status !== 0) {
  fail('esbuild could not bundle the image-upload probe: ' + (bundle.stderr || '').trim().slice(0, 500));
} else {
  const res = spawnSync(process.execPath, [join(probeDir, 'probe.bundle.mjs')], {
    cwd: ROOT, encoding: 'utf8', timeout: 180000,
  });
  const text = (res.stdout || '') + (res.stderr || '');
  if (text.trim()) process.stdout.write(text.replace(/^/gm, '  '));
  if ((res.status ?? 1) === 0) pass('the executed probe passed: every refusal, and the honest unavailable path');
  else fail('the executed image-upload probe FAILED (see PROBE FAIL lines above)');
}
console.log('');

/* ---------- B. ONE OWNER, ONE WRITER, AND A TENANT-SCOPED SERVER SIDE ---------- */
console.log('B. THE OWNER IS THE ONLY WRITER, THE BROWSER NEVER TOUCHES STORAGE, AND THE FUNCTION IS TENANT-SCOPED');
const media = read(MEDIA);
const view = read(VIEW);
const screen = read(SCREEN);
const fn = readHome(FUNCTION);
const deploy = readHome(DEPLOY);

/* The browser must never build a Storage URL: that is the function's job, with the service key. */
const srcFiles = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(e.name)) srcFiles.push(p);
  }
})(join(ROOT, 'src'));
const storageWriters = srcFiles.filter((f) => /storage\/v1\/object/.test(readFileSync(f, 'utf8')));

const pairs = [
  ['the ONE owner exports the upload function', /export async function storeProductImage\(/.test(media)],
  ['the owner carries the fail-closed local rules', /export function validateImageFile\(/.test(media) && /MAX_IMAGE_BYTES/.test(media)],
  ['the owner posts to the `platform-media` function', /platform-media/.test(media)],
  ['the owner reports an honest `unavailable` and invents no URL', /'unavailable'/.test(media) && /MEDIA_UNAVAILABLE/.test(media)],
  ['NO browser code builds a Storage URL (the function writes Storage, not the browser)', storageWriters.length === 0],
  ['the function VERIFIES ITS OWN SIGNATURE (sessionAuth.verifyToken)', /verifyToken/.test(fn)],
  ['the function does NOT use the dead operatorAuth helper', !/operatorFromAuthorization/.test(fn)],
  ['the function REQUIRES a tenant', /MEDIA_TENANT_REQUIRED/.test(fn)],
  ['the function caps the content type', /MEDIA_TYPE_NOT_ALLOWED/.test(fn)],
  ['the function caps the byte size', /MEDIA_TOO_LARGE/.test(fn)],
  ['the function files the object under the TENANT prefix', /\$\{tenantId\}\/\$\{sku\}/.test(fn)],
  ['the function never reports a failure as success', /MEDIA_WRITE_FAILED/.test(fn)],
  ['the catalog view calls the ONE owner', /storeProductImage\(file, \{/.test(view)],
  ['the catalog view stores the URL the owner returned', /setImageUrl\(result\.url\)/.test(view)],
  ['the screen supplies the brand\'s OWN tenant', /tenantId=\{brandId \?\? ''\}/.test(screen)],
  ['the deploy manifest declares `platform-media` with --no-verify-jwt', deploy.includes('functions deploy platform-media --no-verify-jwt')],
];
for (const [what, okv] of pairs) { if (okv) pass(what); else fail(what); }

console.log('');
if (failures === 0) console.log('IMAGE_UPLOAD_PASS');
else console.log(`IMAGE_UPLOAD_FAIL — ${failures} failure(s)`);
process.exit(failures === 0 ? 0 : 1);

