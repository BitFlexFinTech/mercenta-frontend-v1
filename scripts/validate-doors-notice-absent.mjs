#!/usr/bin/env node
/**
 * §ABSENCE GUARD (rule 08) — 2026-12-05 (owner instruction).
 *
 * WHAT WAS REMOVED. `src/components/marketing/DoorsNotice.tsx` rendered a panel
 * headed "The platform opens soon", carrying the message "The Mercenta platform
 * opens soon. Explore the full platform demo at demo.mercenta.co.uk." and a
 * BUTTON labelled "Explore the live demo" pointing at the demonstration build.
 * It was issued from `src/App.tsx` (the sign-in route on the corporate host) and
 * `src/components/marketing/Home.tsx` (a dismissed overlay). The owner found it
 * reachable from the public homepage and instructed: delete that message and
 * that button — the public site must never advertise or link the backend.
 *
 * WHY THIS CHECK EXISTS RATHER THAN BEING DELETED. The removed thing was asserted
 * only by its own source; nothing proved it stayed gone. This is the rewritten
 * assertion (rule 08): it FAILS if the component, the message, the invitation
 * phrasing or the button label ever returns to any renderable file under src/.
 * A COMMENT may quote the removed wording (that is the dated history rule 10
 * requires), so comments are stripped before the scan — a comment cannot render.
 *
 * Mutation-proved able to fail: the component re-created → DN1 + DN2 FAIL →
 * removed again (tree byte-identical, recorded in the session report).
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  if (ok) {
    pass += 1;
    console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`);
  } else {
    fail += 1;
    console.log(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
  }
};

const BANNED = [
  /opens soon/i,
  /explore the live demo/i,
  /full platform demo/i,
  /DoorsNotice/,
  /DOORS_NOTICE/,
];
const stripComments = (src) =>
  src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '').replace(/^[ \t]*\*.*$/gm, '');
const violationsIn = (src) => BANNED.filter((re) => re.test(stripComments(src)));

/* DN1 — the component file itself must not exist. */
check(
  'DN1 the removed DoorsNotice component does not exist',
  !existsSync(resolve(ROOT, 'src/components/marketing/DoorsNotice.tsx'))
);

/* DN2 — the notice/invitation may not return to ANY renderable file under src/. */
const walk = (dir) =>
  readdirSync(dir).flatMap((entry) => {
    const p = join(dir, entry);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
const srcFiles = walk(resolve(ROOT, 'src')).filter((p) => /\.(ts|tsx)$/.test(p));
const offenders = srcFiles
  .filter((p) => violationsIn(readFileSync(p, 'utf8')).length > 0)
  .map((p) => p.replace(ROOT + '/', ''));
check(
  'DN2 the "platform opens soon / explore the live demo" message and the demo button exist in NO renderable src/ file',
  offenders.length === 0,
  offenders.length ? offenders.join(', ') : `${srcFiles.length} files clean`
);

/* DN3 — the GATE ITSELF must survive: the removal is the notice, never the
   fail-closed refusal that keeps the platform unreachable from the corporate host. */
const doorsPath = resolve(ROOT, 'src/config/doors.ts');
const doors = existsSync(doorsPath) ? readFileSync(doorsPath, 'utf8') : '';
check(
  'DN3 the gate SURVIVES — doors.ts still declares platformLinksGated() and PLATFORM_READY=false',
  /platformLinksGated/.test(doors) && /PLATFORM_READY\s*=\s*false/.test(doors)
);

console.log(`\n${fail === 0 ? 'PASS' : 'FAIL'} — ${pass} pass · ${fail} fail`);
process.exit(fail === 0 ? 0 : 1);
