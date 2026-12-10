#!/usr/bin/env node
/**
 * §P3 (2026-12-10) — GATE: every provider API has exactly ONE adapter.
 *
 * WHY THIS EXISTS. The owner rule is that each connected API gets exactly one
 * adapter, and everything else reads that adapter output. Before this gate any
 * file could call a provider directly, so a host, a credential or a payload
 * shape could be duplicated and then drift. This gate names the ONE adapter per
 * provider and FAILS when any other file mentions that provider host in code.
 *
 * COMMENTS ARE SKIPPED: a repoint comment may legitimately name a host it removed.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const NEWLINE = String.fromCharCode(10);

/** provider -> the ONE adapter allowed to mention its host in CODE */
const ADAPTERS = [
  { id: "DHL Express", tokens: ["express.api.dhl.com", "api-eu.dhl.com", "mydhlapi"], adapters: ["server/dhlApiProxy.ts"] },
  { id: "Xero", tokens: ["api.xero.com"], adapters: ["src/services/xero/"] },
  { id: "HMRC", tokens: ["service.hmrc.gov.uk"], adapters: ["src/lib/compliance/"] },
  { id: "Amazon SP-API", tokens: ["sellingpartnerapi"], adapters: ["src/lib/spapi/"] },
  { id: "EasyPost", tokens: ["api.easypost.com"], adapters: [] },
  { id: "FedEx", tokens: ["apis.fedex.com"], adapters: [] },
];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry === ".git") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(relative(ROOT, p));
  }
  return out;
}

const FILES = [...walk(join(ROOT, "src")), ...walk(join(ROOT, "server"))];

let failures = 0;
const fail = (m) => { failures++; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);

console.log("ADAPTER ISOLATION (measured)\n");

for (const prov of ADAPTERS) {
  const hits = [];
  for (const f of FILES) {
    const allowed = prov.adapters.some((a) => (a.endsWith("/") ? f.startsWith(a) : f === a));
    if (allowed) continue;
    let n = 0;
    for (const line of readFileSync(join(ROOT, f), "utf8").split(NEWLINE)) {
      n++;
      const t = line.trim();
      if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
      if (prov.tokens.some((tok) => t.includes(tok))) hits.push(f + ":" + n + "  " + t.slice(0, 90));
    }
  }
  if (hits.length === 0) pass(prov.id + ": nothing outside its adapter calls it (" + (prov.adapters.length ? prov.adapters.join(", ") : "no adapter declared") + ")");
  else { fail(prov.id + ": " + hits.length + " call(s) OUTSIDE the adapter"); for (const h of hits) console.log("      " + h); }
}

/* §P3 — DEMO MODE NEVER CALLS THE ADAPTER: the browser DHL client must keep
   its demo refusal. If this assertion fails, the guard was removed. */
{
  const clientPath = "src/lib/dhl/client.ts";
  const text = readFileSync(join(ROOT, clientPath), "utf8");
  if (text.includes("DEMO_MODE_NO_CARRIER_CALL") && text.includes("isDemoEnvironment")) {
    pass("demo mode refuses to call the DHL adapter (guard present in " + clientPath + ")");
  } else {
    fail("the DEMO-mode carrier refusal is MISSING from " + clientPath);
  }
}

console.log("\nADAPTER_ISOLATION: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
