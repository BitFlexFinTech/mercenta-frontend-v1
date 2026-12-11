#!/usr/bin/env node
/**
 * §CORRECTION (2026-12-12) — GATE: NO CARRIER **BACK-END** EXPOSURE TO A BRAND.
 *
 * ── OWNER CORRECTION — RECORDED VERBATIM ────────────────────────────────────────
 * The §P2/§P9 version of this gate banned the CARRIER NAME itself. That was an
 * OVER-CORRECTION, and the owner has corrected it:
 *
 *   "Brands SHOULD see which carrier is shipping their goods (carrier name, service
 *    name, tracking number, waybill). What brands must NEVER see is the commercial
 *    back end: Mercenta's carrier account numbers and billing group (238152931,
 *    1005267648), the raw carrier cost, negotiated rates, discounts, the commission
 *    percentage or margin, EasyPost and its IDs (ca_, shp_, rate_, label URLs), and
 *    carrier credit terms such as 'DHL Express Credit Account' or Net-30. The brand
 *    sees Mercenta's final Freight Rate under a Mercenta billing reference."
 *
 * So this gate bans the BACK END and ONLY the back end. A carrier name, a carrier
 * service name, a waybill and a tracking number are LEGITIMATE brand-facing facts,
 * and section 1 below PROVES this gate does not flag them — otherwise a future
 * session could quietly re-introduce the over-correction and every gate would still
 * be green.
 *
 * ── TWO SEVERITIES, AND WHY ─────────────────────────────────────────────────────
 *  · ABSOLUTE — never permitted on a brand-facing surface, under any condition: the
 *    carrier ACCOUNT numbers, the billing group, EasyPost and its identifiers, and
 *    carrier credit terms. A brand-facing file has no legitimate reason to name any
 *    of them, so there is no exception for any of them.
 *  · GUARDED — the RAW carrier cost and the SHIPPING commission/margin. Mercenta
 *    STAFF must still see these on the shared shipping screens (a brand must not, and
 *    removing staff visibility would be deleting working functionality). The server
 *    only ever sends them to a non-brand viewer, so a guarded reference cannot reach
 *    a brand; an UNGUARDED one could. This gate requires every such reference to sit
 *    behind a staff guard and fails the moment one does not.
 *
 * ── DELIBERATELY NOT BANNED (measured, not assumed) ─────────────────────────────
 *  · `commissionRatePct` — the BRAND'S OWN commercial-model rate (Model A/B). The
 *    canonical business model requires the brand to see its own relationship
 *    read-only in Settings → Commercial Relationship. A different fact from the
 *    shipping Freight Rate mark-up.
 *  · `marginPct` — the 1P margin SPREAD in the BWS product intelligence, which has
 *    nothing to do with the carrier back end.
 * A gate that banned those would be a false positive, and a false positive teaches
 * the next writer to work around the gate instead of trusting it.
 *
 * A CHECK THAT FINDS NOTHING IS A FAILURE (rule 10 §5): if the declared brand-facing
 * scope resolves to no files, this gate FAILS rather than reporting a green.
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
  /* §P3 (2026-12-10) — this folder is MOUNTED BY A BRAND SCREEN
     (BrandLogisticsScreen renders DhlMyDhlPortal), so it is brand-reachable. */
  "src/next/screens/dhl/",
  /* §P9 (2026-12-11) — THE SIDEBAR RENDERS BRAND NAVIGATION: its nav lists are
     chosen BY SESSION TIER, so anything in them is shown to a brand. */
  "src/components/layout/",
  "server/platformState.ts",
];

/* ABSOLUTE — never permitted on a brand-facing surface, unconditionally. Each entry
   carries the owner's own words, so the list cannot drift from the rule. */
const ABSOLUTE_BANNED = [
  /* "Mercenta's carrier account numbers and billing group" */
  { id: "CARRIER-ACCOUNT", why: "Mercenta's carrier account number", re: /\b238152931\b/ },
  { id: "BILLING-GROUP", why: "Mercenta's carrier billing group", re: /\b1005267648\b/ },
  /* "EasyPost and its IDs (ca_, shp_, rate_, label URLs)" */
  { id: "EASYPOST", why: "EasyPost itself", re: /\beasypost\b/i },
  { id: "EASYPOST-ID", why: "an EasyPost object id (ca_ / shp_ / rate_)", re: /\b(?:ca|shp|rate)_[A-Za-z0-9]/ },
  { id: "LABEL-URL", why: "a carrier label URL", re: /\b(?:labelUrl|label_url|postage_label|labelPdfUrl)\b/ },
  /* "carrier credit terms such as 'DHL Express Credit Account' or Net-30".
     DELIBERATELY NARROW: a CARRIER must qualify the phrase. Mercenta's OWN
     "Business Credit Account" is a brand-facing product of ours, not a carrier's
     credit terms, and must not be flagged — the first version of this regex
     reported two of those and was fixed (a false positive teaches work-arounds). */
  {
    id: "CARRIER-CREDIT",
    why: "carrier credit terms",
    re: /\b(?:DHL|FedEx|Palletline|UPS|carrier)\b[^\n]{0,32}\bcredit account\b|\bNet[ -]?30\b|\bNet[ -]?60\b/i,
  },
];

/* GUARDED — permitted ONLY behind an explicit Mercenta-staff guard.
   "the raw carrier cost, negotiated rates, discounts, the commission percentage or margin" */
const GUARDED_BANNED = [
  {
    id: "RAW-CARRIER-COST",
    why: "the raw carrier cost",
    re: /\b(?:carrierCostGbp|carrierBaseFreightGbp|rawCarrierBase|carrierInvoiceCost|carrierCostPrice|carrierPayable)\b/,
  },
  {
    id: "NEGOTIATED-TERMS",
    why: "a negotiated carrier rate or discount",
    re: /\b(?:negotiatedRate|negotiatedDiscount|POSTAGE_DISCOUNT)\b/,
  },
  {
    id: "SHIPPING-COMMISSION",
    why: "the shipping commission percentage or margin",
    re: /\b(?:mercentaCommissionGbp|SHIPPING_COMMISSION_PCT|shippingCommissionPct|shippingCommissionGbp)\b/,
  },
];

/* The staff guards that make a GUARDED reference unreachable to a brand. */
const STAFF_GUARD = /\b(?:isSuperAdmin|effectiveSuperAdmin|isMercentaStaff)\s*&&/;
/* How many lines above a GUARDED hit its guard may appear (the guard opens a block). */
const GUARD_LOOKBACK = 6;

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
const fail = (m) => { failures++; console.log("  \u2717 " + m); };
const pass = (m) => console.log("  \u2713 " + m);

/**
 * §P9 (2026-12-11) — A COMMENT IS NOT RENDERED COPY. A multi-line block comment's
 * CONTINUATION lines begin with ordinary text, so a comment that correctly EXPLAINS
 * the carrier policy would otherwise be reported as an exposure. Comments are removed
 * BEFORE the scan with newlines preserved, so a real finding's line number stays true.
 * `//` counts as a comment only when it does not follow a `:` — so a `https://…` URL
 * is left intact and a banned token after one is still caught.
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

/**
 * The classifier, as ONE function: section 1 executes it against known-bad AND
 * known-good samples, section 3 runs it over the real files. A gate that only ever
 * runs against the repository cannot prove it still catches anything.
 */
function classify(lines) {
  const hits = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
    if (/^import\b/.test(t) || /\bfrom\s*["']/.test(t)) continue;
    for (const b of ABSOLUTE_BANNED) {
      if (b.re.test(t)) hits.push({ sev: "ABSOLUTE", id: b.id, why: b.why, line: i + 1, text: t });
    }
    for (const b of GUARDED_BANNED) {
      if (!b.re.test(t)) continue;
      let guarded = false;
      for (let k = Math.max(0, i - GUARD_LOOKBACK); k < i; k++) {
        if (STAFF_GUARD.test(lines[k])) { guarded = true; break; }
      }
      hits.push({ sev: guarded ? "GUARDED-OK" : "ABSOLUTE", id: b.id, why: b.why, line: i + 1, text: t });
    }
  }
  return hits;
}

console.log("NO CARRIER BACK-END EXPOSURE TO A BRAND (measured)\n");

console.log("1. THE GATE IS PROVED ABLE TO FAIL — AND PROVED NOT TO OVER-BAN");
{
  /* Known-BAD: each of the six classes the owner named, planted in rendered copy. */
  const BAD = [
    ["CARRIER-ACCOUNT", 'const acct = "238152931";'],
    ["BILLING-GROUP", 'const billingGroup = "1005267648";'],
    ["RAW-CARRIER-COST", "const x = quote.carrierBaseFreightGbp;"],
    ["SHIPPING-COMMISSION", "const y = quote.mercentaCommissionGbp;"],
    ["EASYPOST-ID", "const id = 'shp_9f2c1a4b7e';"],
    ["CARRIER-CREDIT", 'const terms = "DHL Express Credit Account";'],
  ];
  let selfOk = true;
  for (const [wantId, sample] of BAD) {
    const caught = classify([sample]).some((h) => h.id === wantId && h.sev === "ABSOLUTE");
    if (!caught) { fail("self-test: the gate did NOT catch a planted " + wantId + " — the gate is broken"); selfOk = false; }
  }
  if (selfOk) pass("all " + BAD.length + " planted back-end classes are caught (account, billing group, raw cost, commission, EasyPost id, credit terms)");

  /* Known-GOOD: the facts the owner says a brand SHOULD see. If any of these trip the
     gate, the over-correction has crept back in. */
  const GOOD = [
    'const carrierName = "DHL Express";',
    'const serviceName = "DHL Express Worldwide (Priority)";',
    'const waybillNumber = "DHL-884102941";',
    'const trackingNumber = "MER-PO-9007";',
    'const rateId = "MR-EXP-4F2A91";',
    "const freightRateGbp = rate.totalShippingGbp;",
    "const billingRef = previewWaybillRef;",
    "const ownRate = record.commissionRatePct;",
    "const spread = marginPct;",
    /* Mercenta's OWN credit line for a brand is not a carrier's credit terms. */
    "const ourProduct = 'Mercenta Business Credit Account';",
  ];
  const falsePositives = GOOD.flatMap((s) => classify([s]).filter((h) => h.sev === "ABSOLUTE"));
  if (falsePositives.length) {
    fail(falsePositives.length + " LEGITIMATE brand-facing fact(s) were flagged — this is the over-correction returning: " +
      falsePositives.map((h) => h.id + " in " + h.text).join(" | "));
  } else {
    pass("carrier name, service name, waybill, tracking, rateId, Freight Rate and the brand's OWN rate are NOT flagged (" + GOOD.length + " samples)");
  }

  /* A GUARDED internal value is staff-only and must be ALLOWED; an unguarded one must fail. */
  const guarded = classify(["if (effectiveSuperAdmin && quote._internal) {", "  show(quote._internal.carrierBaseFreightGbp);"]);
  if (guarded.some((h) => h.sev === "ABSOLUTE")) fail("a staff-guarded raw cost was reported as an exposure — the guard rule is wrong");
  else pass("a staff-guarded raw cost is permitted (staff keep it, a brand cannot reach it)");
  const unguarded = classify(["show(quote._internal.carrierBaseFreightGbp);"]);
  if (!unguarded.some((h) => h.sev === "ABSOLUTE")) fail("an UNGUARDED raw cost was NOT caught — a brand could read it");
  else pass("an UNGUARDED raw cost is caught");
}
console.log("");

console.log("2. THE BRAND-FACING SCOPE RESOLVES");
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
if (inScope.length === 0) fail("the brand-facing scope resolved to NO files — a check that finds nothing is a FAILURE, not a pass");
else pass(inScope.length + " brand-facing files resolved across " + BRAND_FACING.length + " declared paths");
console.log("");

console.log("3. NO BRAND-FACING FILE CARRIES THE CARRIER BACK END");
{
  const hits = [];
  let guardedCount = 0;
  for (const f of inScope) {
    const lines = stripCommentsKeepLines(readFileSync(join(ROOT, f), "utf8")).split(NEWLINE);
    for (const h of classify(lines)) {
      if (h.sev === "GUARDED-OK") { guardedCount++; continue; }
      hits.push(f + ":" + h.line + "  [" + h.id + " — " + h.why + "]  " + h.text.slice(0, 88));
    }
  }
  if (hits.length === 0) pass("no carrier account, billing group, raw cost, negotiated term, shipping commission, EasyPost id or credit term is reachable by a brand");
  else { fail(hits.length + " carrier back-end exposure(s) on brand-facing surfaces"); for (const h of hits) console.log("      " + h); }
  if (guardedCount > 0) pass(guardedCount + " internal cost/commission reference(s) sit behind a staff guard");
}
console.log("");

console.log("NO_CARRIER_EXPOSURE: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
