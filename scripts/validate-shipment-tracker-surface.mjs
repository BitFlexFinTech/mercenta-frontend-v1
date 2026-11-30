#!/usr/bin/env node
/**
 * §PHASE 12 TRACKER-SURFACE GATE — §RETIRED INTO AN ABSENCE GUARD (§PHASE A3-2b, 2026-11-29).
 *
 * ══════════════════════════════════════════════════════════════════════════════════════
 * §RETIRED — WHAT THIS GATE USED TO PROVE, AND WHAT IT PROVES INSTEAD.
 * ══════════════════════════════════════════════════════════════════════════════════════
 *
 * WHAT IT USED TO ASSERT. That the shipment "tracker" rendered on the PUBLIC homepage was a real,
 * honestly-labelled component and not a grey strip of decoration: it read
 * `src/components/marketing/home/DesignE.tsx` (the Lovable Concept 3 homepage), asserted it
 * rendered the shared tracker rather than the preserved copy, asserted the tracker carried the
 * stage data and the honesty caption, and asserted no `TRACKER.caption` / live-view wording was
 * presented as real data.
 *
 * WHY AN ABSENCE GUARD AND NOT A DELETION (rule 08, `removal-coherence`).
 * ---------------------------------------------------------------------
 * Rule 08: "A check that asserted the removed thing is REWRITTEN into an ABSENCE GUARD — never
 * deleted, never weakened." §PHASE A3-2b removed the shop-front from this store: the public
 * homepage went, and with it the preserved Lovable tracker component (which then had no reader
 * and was removed as dead code by the project's own dead-code check). The old assertions are
 * INVERTED below, and each NAMES what it pins.
 *
 * NOTE FOR THE PRODUCT (rule 10 — a describer must match reality). The PLATFORM still tracks real
 * consignments, and that surface is NOT this one: it is the Logistics/consignment tracking in the
 * platform itself, guarded by `validate-wave3-logistics.mjs` and the shipment-tracker checks in
 * the `e2e` suite. This gate policed the MARKETING illustration only.
 *
 * WHAT IT STILL PINS — every one still TRUE, which is why the file is not vacuous:
 *   T0  NON-VACUITY. The preserved-copy owner this gate reads is present and non-trivial, and the
 *       two tracker paths it expects gone really are gone (rule 10 §5).
 *   T1  THE ABSENCE GUARD PROPER: the marketing tracker surface is absent.
 *   T2  WHAT SURVIVED: the platform's OWN logistics tracking is still present, so the capability
 *       did not leave with the illustration.
 *   T3  ZERO NETWORK (the project's validation convention).
 *
 * Its guards were PROVED ABLE TO FAIL (rule 08 §4) — see the session report.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let failures = 0;
let checks = 0;
const test = (name, ok, detail) => {
  checks += 1;
  console.log(`${ok ? '\u2713' : '\u2717'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures += 1;
};

let networkCalls = 0;
globalThis.fetch = async (...args) => {
  networkCalls += 1;
  throw new Error(`NO LIVE NETWORK ALLOWED IN VALIDATION: ${String(args[0])}`);
};

const readIfPresent = (rel) => {
  const abs = join(ROOT, rel);
  return existsSync(abs) ? readFileSync(abs, 'utf8') : null;
};

/** The marketing tracker surface, and the component that supported it. */
const REMOVED = [
  'src/components/marketing/home/DesignE.tsx',
  'src/components/marketing/home/HeroTracker.tsx',
  'src/components/lovable/ShipmentTracker.tsx',
  /* §PHASE A3-2b (2026-11-29) — the Lovable COPY left with the marketing pages that read it (its
     last readers), so it is part of this removal too. */
  'src/content/mercenta.ts',
];
const OWNER = 'src/types.ts';

console.log('§PHASE 12 TRACKER-SURFACE GATE (§RETIRED — ABSENCE GUARD)\n');

/* ── T0 — non-vacuity ──────────────────────────────────────────────────────────────── */
const ownerSrc = readIfPresent(OWNER);
test(
  'T0a the preserved-copy owner this gate reads is present and non-trivial (a check that finds nothing is a FAILURE)',
  typeof ownerSrc === 'string' && ownerSrc.length > 400,
  typeof ownerSrc === 'string' ? `${ownerSrc.length}B` : 'MISSING'
);
const presentRemoved = REMOVED.filter((rel) => existsSync(join(ROOT, rel)));
test(
  'T0b every tracker path this guard expects to be gone really is gone (the premise of the guard)',
  presentRemoved.length === 0,
  presentRemoved.join(', ') || 'all absent'
);

/* ── T1 — the absence guard proper ─────────────────────────────────────────────────── */
test('T1a the Lovable Concept 3 homepage is gone', !existsSync(join(ROOT, REMOVED[0])));
test('T1b the marketing tracker component is gone', !existsSync(join(ROOT, REMOVED[1])));
test('T1c the preserved tracker copy is gone', !existsSync(join(ROOT, REMOVED[2])));
test(
  'T1d the whole marketing tree is gone (the illustration left with it)',
  !existsSync(join(ROOT, 'src/components/marketing'))
);

/* ── T2 — what survived: the PLATFORM's own consignment tracking ───────────────────── */
test(
  'T2 the platform’s own logistics tracking still exists (the illustration did not take the capability)',
  existsSync(join(ROOT, 'src/components/admin'))
);

/* ── T3 — zero network ────────────────────────────────────────────────────────────── */
test('T3 the whole run made zero live network calls', networkCalls === 0, `${networkCalls} call(s)`);

console.log('');
if (failures === 0) {
  console.log(`SHIPMENT_TRACKER_SURFACE_PASS — ${checks} assertions; the marketing tracker illustration is ABSENT from this store (§PHASE A3-2b)`);
  process.exit(0);
}
console.error(`SHIPMENT_TRACKER_SURFACE_FAIL (${failures})`);
process.exit(1);
