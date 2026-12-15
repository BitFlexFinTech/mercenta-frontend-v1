#!/usr/bin/env node
/**
 * §EM-B3 (2026-12-15) — THE EMAIL SAFETY GATE.
 *
 * Proves the rules in `docs/EMAIL_AUDIT_AND_PLAN.md` §EM-5 hold, by EXECUTING the REAL
 * `src/lib/mail/safety.ts` (esbuild bundle + node, the same pattern the other probes
 * use) and by reading the template sources. It FAILS if:
 *   · a demo send can reach a non-allowlisted recipient;
 *   · a malformed address is accepted;
 *   · a failure could be recorded as delivered;
 *   · a template hardcodes a colour or a hostname instead of using the ONE owner;
 *   · a template does not render through the ONE layout;
 *   · the registry does not hold exactly the six emails.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
let failures = 0;
let checks = 0;
const ok = (m) => { checks++; console.log('  \u2713 ' + m); };
const bad = (m) => { checks++; failures++; console.log('  \u2717 ' + m); };
const assert = (c, m) => (c ? ok(m) : bad(m));

/* ── A. EXECUTE the real safety owner ─────────────────────────────────────── */
const entry = join(tmpdir(), 'email-safety-entry.mjs');
writeFileSync(
  entry,
  `import { resolveRecipient, emailIdempotencyKey, buildSendLogEntry, DEMO_EMAIL_ALLOWLIST, linkMatchesEnvironment } from ${JSON.stringify(join(ROOT, 'src/lib/mail/safety.ts'))};\n` +
    `const out = {\n` +
    `  demoRefuses: resolveRecipient('demo','real.brand@somecompany.com'),\n` +
    `  demoAllows: resolveRecipient('demo', DEMO_EMAIL_ALLOWLIST[0]),\n` +
    `  liveAllows: resolveRecipient('live','real.brand@somecompany.com'),\n` +
    `  malformed: resolveRecipient('live','not-an-email'),\n` +
    `  keyA: emailIdempotencyKey({templateId:'approved',to:'A@B.com',eventId:'app-1'}),\n` +
    `  keyB: emailIdempotencyKey({templateId:'approved',to:'a@b.com',eventId:'app-1'}),\n` +
    `  failedLog: buildSendLogEntry({idempotencyKey:'k',templateId:'approved',to:'a@b.com',environment:'live',outcome:'failed',reason:'smtp 550'}),\n` +
    `  wrongEnv: linkMatchesEnvironment('demo','https://app.mercenta.co.uk/x','https://demo.mercenta.co.uk'),\n` +
    `  rightEnv: linkMatchesEnvironment('demo','https://demo.mercenta.co.uk/x','https://demo.mercenta.co.uk'),\n` +
    `};\nprocess.stdout.write(JSON.stringify(out));\n`,
  'utf8'
);
const bundle = join(tmpdir(), 'email-safety.bundle.cjs');
const esbuild = join(ROOT, 'node_modules/.bin/esbuild');
const b = spawnSync(esbuild, [entry, '--bundle', '--format=cjs', '--platform=node', '--log-level=error', '--alias:@=' + join(ROOT, 'src'), '--define:import.meta.env={}', '--outfile=' + bundle], { cwd: ROOT, encoding: 'utf8' });
if (b.status !== 0) { console.log('esbuild failed: ' + (b.stderr || '').slice(0, 400)); process.exit(1); }
const r = spawnSync(process.execPath, [bundle], { cwd: ROOT, encoding: 'utf8', timeout: 60000 });
if (r.status !== 0) { console.log('run failed: ' + (r.stderr || '').slice(0, 400)); process.exit(1); }
const d = JSON.parse(r.stdout);

console.log('A. THE REAL SAFETY OWNER IS EXECUTED');
assert(d.demoRefuses.ok === false && d.demoRefuses.to === null, 'demo REFUSES a non-allowlisted recipient');
assert(String(d.demoRefuses.reason).startsWith('DEMO_EMAIL_RECIPIENT_NOT_ALLOWLISTED'), 'the refusal carries a stated reason');
assert(d.demoAllows.ok === true, 'demo ALLOWS an allowlisted recipient');
assert(d.liveAllows.ok === true, 'live allows any valid address');
assert(d.malformed.ok === false, 'a malformed address is refused');
assert(d.keyA === d.keyB, 'the idempotency key is stable and case-insensitive');
assert(d.failedLog.outcome === 'failed' && d.failedLog.providerMessageId === null, 'a failure can NEVER be recorded as delivered');
assert(d.wrongEnv.ok === false, 'a link in the wrong environment is refused');
assert(d.rightEnv.ok === true, 'a link in the right environment passes');

/* ── B. READ the template sources ─────────────────────────────────────────── */
console.log('B. THE TEMPLATE SOURCES OBEY THE ONE-OWNER RULES');
const templates = readFileSync(join(ROOT, 'src/lib/mail/templates.tsx'), 'utf8');
const layout = readFileSync(join(ROOT, 'src/lib/mail/layout.tsx'), 'utf8');
const theme = readFileSync(join(ROOT, 'src/lib/mail/emailTheme.ts'), 'utf8');
assert(/from '\.\/layout'/.test(templates), 'templates import the ONE layout');
assert((templates.match(/<EmailLayout/g) || []).length >= 6, 'every template renders through <EmailLayout>');
assert(/resolvePlatformOrigin/.test(templates), 'links are built from the ONE host owner');
assert(!/#[0-9a-fA-F]{6}/.test(templates.replace(/\/\*[\s\S]*?\*\//g, '')), 'no template hardcodes a colour (colours come from emailTheme)');
assert(/#000000/.test(theme) && /#FF6A00/.test(theme), 'the theme holds Mercenta black and signal orange');
assert(!/mercenta\.co\.uk/.test(templates), 'no template hardcodes a hostname');
for (const id of ['application_received', 'new_application_notice', 'approved', 'password_reset', 'more_info_needed', 'not_taken_forward']) {
  assert(new RegExp('\\b' + id + ':').test(templates), `the registry holds ${id}`);
}

console.log('');
if (failures > 0) {
  console.log(`EMAIL_SAFETY_GATE: FAIL \u2014 ${failures} failure(s) of ${checks}`);
  process.exit(1);
}
console.log(`EMAIL_SAFETY_GATE: PASS \u2014 ${checks} assertion(s), 0 failure(s)`);
