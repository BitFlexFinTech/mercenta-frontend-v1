#!/usr/bin/env node
/**
 * §P2 (2026-12-10) — GATE: no carrier may be visible to a brand.
 *
 * WHY THIS EXISTS. The owner carrier-billing model is that the CARRIER BILLS
 * MERCENTA and MERCENTA BILLS THE BRAND. The brand deals only with Mercenta, so
 * a carrier name, a carrier account number, a billing group, carrier credit
 * terms or a carrier invoice reference must NEVER be reachable on a
 * brand-facing surface. Until this gate that was untrue: a fabricated carrier
 * account (MER-DHL-UK-8841) with Net-30 credit terms and DHL credit wording
 * appeared on partner portals, on the sign-in screen and in seeded partner data.
 *
 * SCOPE. The declared BRAND_FACING list below. A carrier token in a comment or
 * in an import path is NOT a leak (a repoint comment must be able to name what
 * it removed); a token in user-visible copy IS.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const NEWLINE = String.fromCharCode(10);

const BRAND_FACING = [
  "src/components/bws/",
  "src/components/brand/",
  "src/next/screens/brand/",
  "src/next/screens/unified/",
  "src/components/auth/",
  "src/lib/onboarding/",
  "src/data/bws/",
  /* §P3 (2026-12-10) — ADDED: this folder is MOUNTED BY A BRAND SCREEN
     (BrandLogisticsScreen renders DhlMyDhlPortal), so its carrier copy is
     brand-reachable and must be covered. It was a FALSE GREEN before. */
  "src/next/screens/dhl/",
  "server/platformState.ts",
];

const CARRIER_TOKENS = ["DHL", "MER-DHL", "Net-30", "net-30", "1005267648", "238152931"];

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

console.log("NO CARRIER EXPOSURE TO A BRAND (measured)\n");

const inScope = [];
for (const prefix of BRAND_FACING) {
  try {
    const s = statSync(join(ROOT, prefix));
    if (s.isDirectory()) inScope.push(...walk(join(ROOT, prefix)));
    else inScope.push(prefix);
  } catch {
    fail("declared brand-facing path does not exist: " + prefix);
  }
}

const hits = [];
for (const f of inScope) {
  let n = 0;
  for (const line of readFileSync(join(ROOT, f), "utf8").split(NEWLINE)) {
    n++;
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
    if (/^import\b/.test(t) || /\bfrom\s*["|]/.test(t)) continue;
    for (const tok of CARRIER_TOKENS) {
      if (t.includes(tok)) hits.push(f + ":" + n + "  [" + tok + "]  " + t.slice(0, 96));
    }
  }
}

if (hits.length === 0) pass("no carrier token is reachable on any brand-facing surface (" + inScope.length + " files scanned)");
else { fail(hits.length + " carrier exposure(s) on brand-facing surfaces"); for (const h of hits) console.log("      " + h); }

console.log("\nNO_CARRIER_EXPOSURE: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
