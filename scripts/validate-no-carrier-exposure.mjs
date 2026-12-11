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
  /* §P9 (2026-12-11) — ADDED: THE SIDEBAR RENDERS BRAND NAVIGATION. Its nav lists are
     chosen BY SESSION TIER (`sessionTier === 'brand'` returns BWS_PARTNER_NAV_ITEMS /
     TALENT_PARTNER_NAV_ITEMS / CORE_BRAND_NAV_ITEMS), so a carrier name in any of them
     is shown to a brand. Measured before this change: FOUR brand-facing nav labels read
     "DHL Express MyDHL+" while this gate reported GREEN, because the file was not in
     scope — a FALSE GREEN of exactly the kind §P3 removed. The labels are now
     "Shipping Portal" and the file is covered. */
  "src/components/layout/",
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
/**
 * §P9 (2026-12-11) — A COMMENT IS NOT RENDERED COPY.
 *
 * This gate skipped only lines that START with `//`, `*` or `/*`. A multi-line block
 * comment's CONTINUATION lines begin with ordinary text, so a §P9 comment that
 * correctly EXPLAINS the carrier policy ("…DHL selectable, FedEx greyed…") was
 * reported as a carrier exposure on a brand-facing surface — a false positive that
 * would force every future writer to avoid naming the carrier while documenting it.
 * Comments are therefore removed BEFORE the scan, with newlines preserved so the line
 * numbers in a real finding stay true. `//` is only a comment when it does not follow
 * a `:` — so a `https://…` URL is left intact and a token after one is still caught.
 */
function stripCommentsKeepLines(src) {
  let out = "";
  let i = 0;
  let inBlock = false;
  let inLine = false;
  while (i < src.length) {
    const c = src[i];
    const d = src[i + 1];
    if (inBlock) {
      if (c === "*" && d === "/") { inBlock = false; out += "  "; i += 2; continue; }
      out += c === "\n" ? "\n" : " ";
      i++;
      continue;
    }
    if (inLine) {
      if (c === "\n") { inLine = false; out += "\n"; i++; continue; }
      out += " ";
      i++;
      continue;
    }
    if (c === "/" && d === "*") { inBlock = true; out += "  "; i += 2; continue; }
    if (c === "/" && d === "/" && src[i - 1] !== ":") { inLine = true; out += "  "; i += 2; continue; }
    out += c;
    i++;
  }
  return out;
}

for (const f of inScope) {
  let n = 0;
  const stripped = stripCommentsKeepLines(readFileSync(join(ROOT, f), "utf8"));
  for (const line of stripped.split(NEWLINE)) {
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
