#!/usr/bin/env node
/**
 * §AI (2026-12-10) — GATE: DEMO MAY REQUEST FREE MODELS ONLY (owner rule, strict).
 *
 * WHY. The model list is a server owner and is editable, so a paid id could be
 * added to it and then become reachable from demo. This gate reads the owner and
 * FAILS unless the demo allowlist is built by the POSITIVE :free filter and names
 * no paid id.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const FILE = "server/aiRegistry.ts";
const text = readFileSync(join(ROOT, FILE), "utf8");

let failures = 0;
const fail = (m) => { failures++; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);

console.log("DEMO FREE-ONLY MODELS (measured)\n");

const start = text.indexOf("OPENROUTER_DEMO_MODEL_IDS");
const end = text.indexOf("OPENROUTER_NON_FREE_MODEL_IDS");
if (start === -1 || end === -1 || end < start) {
  fail("cannot find the demo allowlist and the non-free list in " + FILE + " — a check that finds NOTHING is a failure, not a pass");
} else {
  const demoBlock = text.slice(start, end);
  const positiveFilter = /\.filter\(\(id\) => id\.endsWith\(.*:free.*\) \|\| id === .*openrouter\/free.*\)/;
  if (positiveFilter.test(demoBlock)) pass("the demo allowlist is built by the POSITIVE :free filter");
  else fail("the demo allowlist is NOT built by the positive :free filter — a paid id could be present");
  const paid = ["gpt-oss", "v4.1-flash"].filter((tok) => demoBlock.includes(tok));
  if (paid.length === 0) pass("no known paid model id appears in the demo allowlist");
  else fail("a PAID model id appears in the demo allowlist: " + paid.join(", "));
}

console.log("\nDEMO_FREE_ONLY_MODELS: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
