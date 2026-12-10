#!/usr/bin/env node
/**
 * §P2 (2026-12-10) — ABSENCE GUARD: no invented DHL account number.
 *
 * WHY THIS EXISTS. `server/dhlApiProxy.ts` fell back to the literal 987654321
 * when DHL_ACCOUNT_NUMBER was unset. That number is a DOCUMENTATION EXAMPLE,
 * not an account - it came from an AI Studio blueprint page - so the server
 * could report a made-up account number as if it were real. The account now
 * comes from the ONE owner (src/config/dhlAccounts.ts) and never from a
 * guessed literal. This guard keeps it that way.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const NEWLINE = String.fromCharCode(10);
const INVENTED = "987654321";

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry === ".git") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

let failures = 0;
const fail = (m) => { failures++; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);

console.log("NO INVENTED DHL ACCOUNT (measured)\n");

let hits = 0;
for (const f of [...walk(join(ROOT, "src")), ...walk(join(ROOT, "server"))]) {
  let n = 0;
  for (const line of readFileSync(join(ROOT, f), "utf8").split(NEWLINE)) {
    n++;
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
    if (t.includes(INVENTED)) { hits++; fail("invented account literal " + INVENTED + " in " + f + ":" + n); }
  }
}
if (!hits) pass("no invented DHL account number exists in code (the account comes from src/config/dhlAccounts.ts)");

console.log("\nNO_INVENTED_DHL_ACCOUNT: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
