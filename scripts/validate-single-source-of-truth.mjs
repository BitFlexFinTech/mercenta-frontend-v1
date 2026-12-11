#!/usr/bin/env node
/**
 * §P0 (2026-12-10) — GATE: single source of truth.
 *
 * WHY THIS EXISTS. The freight mark-up was declared FOUR times — 50 percent in
 * two files, a 7 percent fallback, a 7/7/8 percent admin seed and a hardcoded
 * 12.5 percent in the server — and the UK VAT rate FOUR times. A brand could be
 * charged one number while the server quote and the ledger assumed another. A
 * written fact with two authors is a false statement about the product
 * (`10-describers-must-match-reality`).
 *
 * WHAT IT DOES. For every PINNED FACT it scans `src/` and `server/` for a
 * DEFINITION pattern. A file may match only if it is the fact OWNER, or an
 * explicitly declared, still-live duplicate awaiting its own phase. A NEW
 * duplicate FAILS; a STALE allowlist entry FAILS; and an owner that no longer
 * matches FAILS — a check that finds NOTHING is a failure, not a pass.
 *
 * IT DISCOVERS ITS FILES by walking the tree; there is no hand-written file list.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry === ".git") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

const ALL_FILES = [...walk(join(ROOT, "src")), ...walk(join(ROOT, "server"))];

/**
 * The company-identity duplicates that STILL EXIST. Each is scheduled as its own
 * phase (b: identity literals into company.ts). This list must SHRINK; a file
 * that stops matching FAILS the gate, so the list can never go stale.
 */
const KNOWN_IDENTITY_DUPLICATES = [
  "server/footerBadgesSeed.ts",
  "src/components/admin/FooterBadgesManager.tsx",
  "src/components/auth/Login.tsx",
  "src/components/layout/Sidebar.tsx",
  "src/config/publicPages.ts",
  "src/data/brandDossiers.ts",
  "src/lib/api/platformClient.ts",
  "src/lib/onboarding/buyResellExplainer.ts",
  "src/lib/onboarding/loa.ts",
  "src/lib/onboarding/vaasAgreement.ts",
  "src/next/screens/brand/BrandOnboardingView.tsx",
  "src/next/screens/unified/SpapiDppGovernanceScreen.tsx",
  "src/next/screens/unified/UnifiedCommandCenter.tsx",
];

const SHIPPING_SCOPE = ["src/config/", "src/lib/shipping/", "src/next/screens/dhl/", "server/"];

const FACTS = [
  {
    id: "freight mark-up / commission percentage",
    owner: "src/config/shippingCommercial.ts",
    definition: /(SHIPPING_COMMISSION_PCT(?:_DEFAULT)?\s*=\s*[\d.]+|markupValue:\s*[\d.]+|ratePct:\s*[1-9][\d.]*|DEFAULT_MARKUP_PERCENTAGE\s*=)/,
    allowlist: [],
  },
  {
    id: "UK standard VAT rate",
    owner: "src/config/vat.ts",
    definition: /(UK_STANDARD_VAT_RATE_PCT\s*=\s*[\d.]+|VAT_RATE_PCT_PLACEHOLDER\s*=\s*[\d.]+|vatRate:\s*[\d.]+)/,
    allowlist: [],
  },
  {
    id: "import duty rate (looked up from the UK Global Tariff, never invented)",
    /* §P7 (2026-12-11) — REPOINTED, NOT WEAKENED. The old contract was "a single
       number in src/config/shippingCommercial.ts" (a flat 4.5% with no HS code and
       no source — an invention). The rate is now owned by the measured UK Global
       Tariff table, cited to HMRC's own API. The definition ALSO matches the old
       invented forms, so this gate now FAILS if either is ever reintroduced
       anywhere in the shipping scope — a stronger check than the one it replaces. */
    owner: "src/config/ukGlobalTariff.ts",
    definition: /(thirdCountryDutyPct:\s*[\d.]+|IMPORT_DUTY_RATE_PCT_PLACEHOLDER\s*=\s*[\d.]+|\*\s*0\.045\b)/,
    only: SHIPPING_SCOPE,
    allowlist: [],
  },
  {
    id: "units per carton (the carton rule)",
    owner: "src/config/shippingCommercial.ts",
    definition: /(Math\.ceil\([^\n)]*\/\s*6\s*\)|UNITS_PER_CARTON\s*=\s*\d+)/,
    allowlist: [],
  },
  {
    id: "DHL account numbers (outbound / billing group)",
    owner: "src/config/dhlAccounts.ts",
    definition: /(238152931|1005267648)/,
    allowlist: [],
  },
  {
    id: "company identity (name / number / EORI / VAT / registered office)",
    owner: "src/config/company.ts",
    definition: /(GB532445309|17457777|128 City Road|MERCENTA PARTNERS LTD)/,
    allowlist: KNOWN_IDENTITY_DUPLICATES,
  },
];

let failures = 0;
const fail = (m) => { failures++; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);

console.log("SINGLE SOURCE OF TRUTH (measured, never retyped)\n");

/**
 * §P7 (2026-12-11) — A COMMENT IS NOT A DEFINITION.
 *
 * This gate reads source text, so a `§Phase … — REPOINTED` comment that QUOTES a
 * removed declaration (which the project's own rules require, so the change is
 * reviewable) was being counted as a live second definition. That is a false
 * positive: the defect is a definition in CODE, not the record of one removed.
 * Comments are therefore stripped before the definition patterns run — exactly
 * as `validate-no-browser-secrets.mjs` already does for the same reason.
 */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1 ");
}

const cache = new Map();
function srcOf(f) {
  if (!cache.has(f)) cache.set(f, stripComments(readFileSync(join(ROOT, f), "utf8")));
  return cache.get(f);
}

for (const fact of FACTS) {
  console.log(fact.id + "  [owner: " + fact.owner + "]");
  const pool = fact.only ? ALL_FILES.filter((f) => fact.only.some((pre) => f.startsWith(pre))) : ALL_FILES;
  if (!fact.definition.test(srcOf(fact.owner))) {
    fail("the OWNER " + fact.owner + " does not match the definition pattern — the fact has no owner, so this check would certify the wrong state");
  } else pass("the owner declares the fact");
  const matches = pool.filter((f) => fact.definition.test(srcOf(f)));
  const unexpected = matches.filter((f) => f !== fact.owner && !fact.allowlist.includes(f));
  const stale = fact.allowlist.filter((f) => !matches.includes(f));
  if (unexpected.length) for (const f of unexpected) fail("SECOND DEFINITION in " + f);
  else pass("no undeclared second definition (" + matches.length + " match, " + fact.allowlist.length + " declared duplicate)");
  for (const f of stale) fail("STALE allowlist entry " + f + " no longer defines the fact — remove it in the same change that fixed it");
  console.log("");
}

console.log("SINGLE_SOURCE_OF_TRUTH: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
