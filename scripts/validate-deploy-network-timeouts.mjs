#!/usr/bin/env node
/**
 * §OWNER DECISION 6 (2026-12-14) — THE NETWORK-TIMEOUT GATE (split out as its own gate).
 *
 * WHY THIS IS ITS OWN GATE. The deploy scripts reach a remote host over SFTP. A host that accepts
 * the session and then stops answering makes an unbounded call HANG INDEFINITELY — measured once as
 * an 11-minute silent stall, killed by hand. That is a release defect, and it is a DIFFERENT concern
 * from "index.html must go last", so it is measured by THIS gate alone: every SFTP/SSH call in a
 * deploy script must be time-bounded (a connect timeout, server keep-alives, and a per-call Python
 * `timeout=`), so a stall becomes a FAILURE the script can act on instead of a hang.
 *
 * WHAT IT CHECKS
 *   A. DISCOVERY — a deploy script is found (a scan that finds nothing exits NON-ZERO, rule 10 §5).
 *   B. CONNECT BOUND — the script's SFTP/SSH option base sets `ConnectTimeout`.
 *   C. KEEP-ALIVE BOUND — it sets `ServerAliveInterval` AND `ServerAliveCountMax` (so a dead
 *      session is detected and torn down rather than waited on forever).
 *   D. PYTHON BOUND — the audit's own SFTP calls carry a `timeout=` (the audit used to be the ONE
 *      call with no bound, which is exactly the 11-minute hang).
 *   E. EVERY CALL — no bare `subprocess.run(SSH …)` survives; they all go through the one bounded
 *      helper.
 *
 * PROVE IT CAN FAIL: delete the `timeout=SFTP_TIMEOUT` argument → FAIL; restore byte-identical.
 *
 * Run: node scripts/validate-deploy-network-timeouts.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0, failures = 0;
const test = (name, ok, detail = '') => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

console.log('\n── §DECISION 6 · DEPLOY NETWORK TIMEOUTS ──');

/* A. DISCOVERY — find the deploy scripts rather than naming one. */
let deployScripts = [];
try {
  deployScripts = readdirSync(join(ROOT, 'scripts')).filter((f) => /^deploy-.*\.sh$/.test(f));
} catch { /* handled below */ }
test('A the deploy script set is discovered (a scan of nothing is a FAILURE)', deployScripts.length >= 1, deployScripts.join(', '));
if (deployScripts.length === 0) { console.log(`\nDEPLOY_NETWORK_TIMEOUTS_FAIL (${failures} of ${checks})`); process.exit(1); }

for (const name of deployScripts) {
  const path = join(ROOT, 'scripts', name);
  const src = existsSync(path) ? readFileSync(path, 'utf8') : '';
  test(`B ${name}: the SFTP option base sets ConnectTimeout`, /ConnectTimeout=\d+/.test(src));
  test(`C ${name}: ServerAliveInterval AND ServerAliveCountMax are set`, /ServerAliveInterval=\d+/.test(src) && /ServerAliveCountMax=\d+/.test(src));
}

/* D+E — the Python audit inside deploy-app.sh must bound its own calls. */
const appPath = join(ROOT, 'scripts', 'deploy-app.sh');
const app = existsSync(appPath) ? readFileSync(appPath, 'utf8') : '';
test('D deploy-app.sh defines a per-call timeout for its audit SFTP sessions', /SFTP_TIMEOUT\s*=\s*\d+/.test(app));
test('D deploy-app.sh passes `timeout=` to subprocess.run', /timeout\s*=\s*SFTP_TIMEOUT/.test(app));
/* E — exactly ONE bounded helper may call `subprocess.run(SSH …)`, and it MUST pass a timeout; the
 * audit itself must route every call through that helper (not call subprocess.run directly). This is
 * the check that would have caught the un-bounded audit call that hung for 11 minutes. */
const rawSshCalls = (app.match(/subprocess\.run\(\s*SSH/g) || []).length;
test('E every audit SFTP call goes through the ONE bounded helper',
  /def run_sftp\(/.test(app) && rawSshCalls === 1 && /run_sftp\(batch\)/.test(app), `raw subprocess.run(SSH…) occurrences: ${rawSshCalls}`);
test('E2 the bounded helper passes a `timeout=` to subprocess.run',
  /subprocess\.run\(\s*SSH[\s\S]{0,200}?timeout\s*=/.test(app));

/* F — THE BULK UPLOAD SESSION MUST BE BOUNDED TOO (the R55 defect, 2026-12-14). The host accepted the
 * upload session and then stopped answering mid-upload; with NO time bound the release HUNG — measured
 * 8+ minutes with the session log frozen. The upload must go through a watchdog helper with an explicit
 * timeout, so a stall becomes a FAILURE the bounded audit can recover from, never a silent hang. */
test('F deploy-app.sh defines an UPLOAD_TIMEOUT for the bulk upload session', /\bUPLOAD_TIMEOUT=/.test(app));
test('F2 the bulk upload session is time-bounded (not a bare sftp_run)',
  /bounded\s+"\$UPLOAD_TIMEOUT"/.test(app) && !/sftp_run\s+"\$BATCH"\s*>\s*\/tmp\/mrc-app-putr\.log/.test(app));

console.log('');
if (failures === 0) console.log(`DEPLOY_NETWORK_TIMEOUTS_GATE: PASS (${checks} check(s))`);
else console.log(`DEPLOY_NETWORK_TIMEOUTS_GATE: FAIL (${failures} of ${checks})`);
process.exit(failures === 0 ? 0 : 1);
