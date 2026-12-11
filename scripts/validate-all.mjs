#!/usr/bin/env node
/**
 * THE STANDARD VALIDATION COMMAND DISCOVERS ITS OWN GATES (2026-12-10).
 *
 * THE DEFECT THIS REPLACES. `validate:all` was a HAND-WRITTEN list of npm scripts.
 * A new gate added to scripts/ was therefore never run unless somebody remembered to
 * edit that list — and the very first gate added after the list was written
 * (scripts/validate-dhl-registration-numbers.mjs) was on disk and NEVER EXECUTED.
 * A gate that does not run proves nothing.
 *
 * WHAT THIS DOES: finds EVERY scripts/validate-*.mjs itself and runs each one. Adding
 * a gate is now enough to make it run — there is no list to forget.
 *
 * Measured before the change: 27 gates named in the list, 28 validate-*.mjs on disk,
 * 1 never run. Measured after: every file on disk is run.
 */
import { readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const SELF = "validate-all.mjs";

const gates = readdirSync(here)
  .filter((f) => /^validate-.*\.mjs$/.test(f) && f !== SELF)
  .sort();

if (gates.length === 0) {
  console.log("VALIDATE_ALL: FAIL \u2014 no scripts/validate-*.mjs gates were discovered. A check that finds nothing is a FAILURE, not a pass.");
  process.exit(1);
}

console.log("VALIDATE_ALL: discovered " + gates.length + " gate(s) in scripts/");
console.log("");

const failed = [];
for (const gate of gates) {
  const res = spawnSync(process.execPath, [join(here, gate)], { stdio: "inherit" });
  if (res.status !== 0) failed.push(gate);
}

console.log("");
console.log("VALIDATE_ALL: " + (gates.length - failed.length) + " of " + gates.length + " gate(s) passed");
if (failed.length) {
  console.log("VALIDATE_ALL: FAIL \u2014 " + failed.length + " gate(s) failed:");
  failed.forEach((f) => console.log("   " + f));
  process.exit(1);
}
console.log("VALIDATE_ALL: PASS");
