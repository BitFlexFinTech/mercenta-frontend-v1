#!/usr/bin/env node
/**
 * §P1 (2026-12-10) — GATE: no provider secret can reach the browser.
 *
 * WHY THIS EXISTS. A Vite build INLINES every VITE_-prefixed value into the
 * published JavaScript, so a provider key held that way is downloadable by
 * anyone with no login and stays in the build output forever. §PHASE B removed
 * that defect for the other providers; this gate keeps it removed for the
 * shipping ones and for any future card. It is also the file a comment in
 * `src/integrations/registry.ts` already claimed existed.
 *
 * COMMENTS ARE SKIPPED deliberately: an explanatory comment legitimately NAMES
 * the removed defect (that is how a repoint is recorded). Only a CODE
 * occurrence is a leak — the same discipline `validate-wave3-logistics` uses.
 *
 * WHAT IT FAILS ON
 *   1. A secret NAME read from the browser environment (import.meta.env).
 *   2. A VITE_-prefixed name that looks like a secret.
 *   3. An environment file TRACKED by git (a secret inside the repository).
 *   4. .env.local not being ignored by git.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = join(import.meta.dirname, "..");
const NEWLINE = String.fromCharCode(10);

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist" || entry === ".git") continue;
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(relative(ROOT, p));
  }
  return out;
}

/** The CODE lines of a file — comment lines are skipped (see the header). */
function codeLines(file) {
  const out = [];
  for (const line of readFileSync(join(ROOT, file), "utf8").split(NEWLINE)) {
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) continue;
    out.push(t);
  }
  return out;
}

let failures = 0;
const fail = (m) => { failures++; console.log("  ✗ " + m); };
const pass = (m) => console.log("  ✓ " + m);

console.log("NO BROWSER SECRETS (measured)\n");

/* 1. A secret NAME must never be READ from the browser environment. */
const secretReadFromBrowser = /import\.meta\.env\??\.[A-Z0-9_]*(API_KEY|SECRET|TOKEN|PASSWORD)/;
const srcFiles = walk(join(ROOT, "src"));
let n1 = 0;
for (const f of srcFiles) {
  for (const t of codeLines(f)) {
    if (secretReadFromBrowser.test(t)) { n1++; fail("a SECRET is read from the browser environment in " + f + " — " + t.slice(0, 70)); }
  }
}
if (!n1) pass("no secret is read from the browser environment in src/ (" + srcFiles.length + " files)");

/* 2. No VITE_-prefixed secret-looking name in CODE. */
const viteSecret = /VITE_[A-Z0-9_]*(API_KEY|SECRET|TOKEN|PASSWORD)/;
let n2 = 0;
for (const f of [...walk(join(ROOT, "src")), ...walk(join(ROOT, "server")), ...walk(join(ROOT, "scripts"))]) {
  if (!/\.(md|mjs|ts|tsx|json)$/.test(f)) continue;
  for (const t of codeLines(f)) {
    if (viteSecret.test(t)) { n2++; fail("a VITE_-prefixed SECRET-looking name appears in " + f + " — " + t.slice(0, 70)); }
  }
}
if (!n2) pass("no VITE_-prefixed secret-looking name exists in code anywhere");

/* 3. No environment file may be tracked by git. */
let tracked = "";
try { tracked = execFileSync("git", ["ls-files", ".env", ".env.local", ".env.production"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch { tracked = ""; }
if (tracked) { fail("an environment file is TRACKED by git: " + tracked); }
else { pass("no environment file is tracked by git"); }

/* 4. .env.local must be ignored. */
let ignored = "";
try { ignored = execFileSync("git", ["check-ignore", ".env.local"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch { ignored = ""; }
if (ignored) { pass(".env.local is ignored by git (" + ignored + ")"); }
else { fail(".env.local is NOT ignored by git — a secret could be committed"); }

console.log("\nNO_BROWSER_SECRETS: " + (failures === 0 ? "PASS" : "FAIL (" + failures + ")"));
process.exit(failures === 0 ? 0 : 1);
