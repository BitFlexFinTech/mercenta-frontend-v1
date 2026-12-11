#!/usr/bin/env node
/**
 * GATE — THE NUMBERS REGISTER.
 *
 * WHY THIS EXISTS. A business cannot run on numbers nobody can explain. This gate
 * makes an unexplained business number a BUILD FAILURE rather than a discovery:
 *
 *   A. STRUCTURE   every entry states a value, a unit, a plain-English meaning, a
 *                  reason, a named decider, an owner file, an owner symbol, its
 *                  readers, where it is displayed, whether it is editable and by
 *                  whom, and a valid status. Ids are unique.
 *   B. OWNER TRUTH the owner file EXISTS and actually contains the registered value.
 *                  An entry that no longer matches its owner file is a false
 *                  statement about the product.
 *   C. COVERAGE    in every DECLARED SURFACE, every numeric literal is either
 *                  registered or listed as deliberately not-registered WITH A REASON.
 *                  An unregistered number fails the build.
 *   D. SYMBOLS     every exported numeric constant in a declared surface has its own
 *                  entry, so a NEW named business constant cannot slip in.
 *   E. NO GUESSING an entry whose reason is unknown says UNEXPLAINED and is never
 *                  given an invented reason; and a reason that says UNEXPLAINED must
 *                  carry the UNEXPLAINED status.
 *   F. FLOOR       if the scan finds (almost) nothing it FAILS rather than reporting a
 *                  comfortable green — a check that finds nothing proves nothing.
 *   G. DOC CURRENT the generated human-readable document matches the owner file.
 *
 * PROVE IT CAN FAIL: plant an unregistered business number in a declared surface
 * (this gate must FAIL), then restore the file byte-identical.
 */
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { render } from './generate-numbers-register.mjs';

const ROOT = process.cwd();
const REGISTER_PATH = path.join(ROOT, 'numbers-register.json');
const DOC_PATH = path.join(ROOT, 'docs', 'NUMBERS_REGISTER.md');

const STATUSES = new Set(['EXPLAINED', 'DEMO_DATA', 'UNEXPLAINED']);
const FLOOR = { entries: 30, surfaces: 8, filesRead: 8, literals: 40 };

let pass = 0;
let fail = 0;
const ok = () => { pass += 1; };
const bad = (m) => { fail += 1; console.log(`  FAIL: ${m}`); };

/**
 * Blank out comments and string literals with SPACES, preserving line breaks, so
 * the numeric scan sees only real code. A character scanner is used rather than
 * regexes because a `//` inside a URL string, or a quote inside a comment, makes
 * regex stripping mangle the file and invent numbers that are not there.
 */
function stripCommentsAndStrings(src) {
  let out = '';
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    const c2 = src[i + 1];
    if (c === '/' && c2 === '/') {
      while (i < n && src[i] !== '\n') { out += ' '; i += 1; }
      continue;
    }
    if (c === '/' && c2 === '*') {
      out += '  '; i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i += 1; }
      if (i < n) { out += '  '; i += 2; }
      continue;
    }
    if (c === "'" || c === '"' || c === '`') {
      out += ' '; i += 1;
      while (i < n) {
        if (src[i] === '\\') { out += '  '; i += 2; continue; }
        if (src[i] === c) { out += ' '; i += 1; break; }
        out += src[i] === '\n' ? '\n' : ' '; i += 1;
      }
      continue;
    }
    out += c; i += 1;
  }
  return out;
}

function normaliseSeparators(src) {
  return src.replace(/(\d)_(?=\d)/g, '$1');
}

/** The region a surface declares: the whole file, or a brace-matched block inside it. */
function extractRegion(text, surface) {
  if (surface.mode === 'whole') return { region: text };
  const start = text.indexOf(surface.block);
  if (start < 0) return null;
  const braceStart = text.indexOf('{', start);
  if (braceStart < 0) return null;
  let depth = 0;
  for (let i = braceStart; i < text.length; i += 1) {
    const c = text[i];
    if (c === '{') depth += 1;
    else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        const region = text.slice(start, i + 1);
        if (surface.blockEnd) {
          // The balanced region ends at the closing brace; the declared blockEnd
          // includes the trailing characters on that line (e.g. `});`), so compare
          // against the rest of the line rather than against the sliced region.
          const nl = text.indexOf('\n', i);
          const tail = text.slice(i, nl === -1 ? text.length : nl).trim();
          if (!tail.startsWith(surface.blockEnd)) return null;
        }
        return { region };
      }
    }
  }
  return null;
}

function numbersIn(src) {
  const found = [];
  const re = /\b\d+(?:\.\d+)?\b/g;
  let m;
  while ((m = re.exec(src)) !== null) found.push(Number(m[0]));
  return found;
}

function main() {
  if (!existsSync(REGISTER_PATH)) {
    console.error('NUMBERS_REGISTER: FAIL — numbers-register.json is missing.');
    process.exit(1);
  }
  const reg = JSON.parse(readFileSync(REGISTER_PATH, 'utf8'));

  // ── A. STRUCTURE ────────────────────────────────────────────────────────────
  const seen = new Set();
  for (const e of reg.entries) {
    const label = e.id || '(entry with no id)';
    if (!e.id) bad('an entry has no id');
    if (seen.has(e.id)) bad(`duplicate entry id: ${e.id}`);
    seen.add(e.id);
    if (e.value === undefined || e.value === null) bad(`${label}: no value`);
    for (const field of ['unit', 'meaning', 'why', 'decidedBy', 'ownerFile', 'ownerSymbol', 'status']) {
      if (!e[field] || String(e[field]).trim() === '') bad(`${label}: missing ${field}`);
    }
    if (!Array.isArray(e.readers) || e.readers.length === 0) bad(`${label}: missing readers`);
    if (!Array.isArray(e.displayedAt) || e.displayedAt.length === 0) bad(`${label}: missing displayedAt`);
    if (!e.editable || !e.editable.by || !e.editable.validation) bad(`${label}: missing editable.by / editable.validation`);
    if (!STATUSES.has(e.status)) bad(`${label}: invalid status "${e.status}"`);
    if (!Array.isArray(e.repos) || e.repos.length === 0) bad(`${label}: missing repos`);
  }
  ok();

  // ── E. NO GUESSING ──────────────────────────────────────────────────────────
  for (const e of reg.entries) {
    const saysUnexplained = String(e.decidedBy || '').trim().toUpperCase().startsWith('UNEXPLAINED');
    if (saysUnexplained && e.status !== 'UNEXPLAINED') {
      bad(`${e.id}: decidedBy says UNEXPLAINED but status is ${e.status}`);
    }
    if (e.status === 'UNEXPLAINED' && !saysUnexplained) {
      bad(`${e.id}: status is UNEXPLAINED but decidedBy does not say so — an unknown reason must be stated, never filled in`);
    }
    if (e.status === 'UNEXPLAINED' && /because|likely|probably|presumably|suggests/i.test(e.why)) {
      bad(`${e.id}: an UNEXPLAINED number must not carry a guessed reason`);
    }
  }
  ok();

  // ── B + C + D. OWNER TRUTH, COVERAGE, SYMBOLS ───────────────────────────────
  let filesRead = 0;
  let literalsScanned = 0;
  for (const surface of reg.surfaces) {
    const abs = path.join(ROOT, surface.file);
    if (!existsSync(abs)) { bad(`declared surface does not exist: ${surface.file}`); continue; }
    filesRead += 1;
    const text = readFileSync(abs, 'utf8');
    const extracted = extractRegion(text, surface);
    if (!extracted) { bad(`could not read the declared region in ${surface.file} (${surface.mode})`); continue; }
    const clean = normaliseSeparators(stripCommentsAndStrings(extracted.region));
    const literals = numbersIn(clean);
    literalsScanned += literals.length;

    const registered = new Set();
    for (const e of reg.entries) {
      if (e.ownerFile !== surface.file) continue;
      for (const v of Array.isArray(e.value) ? e.value : [e.value]) registered.add(Number(v));
    }
    const ignored = new Set((reg.ignoredNumbers[surface.file] || []).map((i) => Number(i.value)));

    // C. every literal is registered or deliberately ignored
    for (const v of [...new Set(literals)].filter((x) => !registered.has(x) && !ignored.has(x))) {
      bad(`${surface.file}: the number ${v} is not registered and is not listed as deliberately not-registered — add an entry or an ignoredNumbers reason`);
    }

    // C2. an ignore-list entry must carry a reason
    for (const ig of reg.ignoredNumbers[surface.file] || []) {
      if (!ig.reason || String(ig.reason).trim() === '') bad(`${surface.file}: ignored number ${ig.value} has no reason`);
    }

    // D. every exported numeric constant has its own entry
    const exportedNumeric = [...clean.matchAll(/export\s+const\s+([A-Za-z0-9_]+)\s*(?::[^=]+)?=\s*(\d+(?:\.\d+)?)\s*;/g)];
    for (const m of exportedNumeric) {
      const symbol = m[1];
      const has = reg.entries.some((e) => e.ownerFile === surface.file && e.ownerSymbol === symbol);
      if (!has) bad(`${surface.file}: exported constant ${symbol} has no register entry with ownerSymbol "${symbol}"`);
    }
  }

  // ── B. OWNER TRUTH — the value must actually be in the owner file ───────────
  // Membership in the file's set of numeric literals, not a regex on text: the
  // literal `12.50` IS the value 12.5, and a regex cannot see that.
  for (const e of reg.entries) {
    const abs = path.join(ROOT, e.ownerFile);
    if (!existsSync(abs)) { bad(`${e.id}: owner file does not exist: ${e.ownerFile}`); continue; }
    const literals = new Set(numbersIn(normaliseSeparators(stripCommentsAndStrings(readFileSync(abs, 'utf8')))));
    for (const v of Array.isArray(e.value) ? e.value : [e.value]) {
      if (!literals.has(Number(v))) bad(`${e.id}: the value ${v} is not present in its owner file ${e.ownerFile} — the register has drifted from the code`);
    }
  }

  // ── F. FLOOR — a check that finds nothing is a failure ──────────────────────
  if (reg.entries.length < FLOOR.entries) bad(`only ${reg.entries.length} entries (floor ${FLOOR.entries})`);
  if (reg.surfaces.length < FLOOR.surfaces) bad(`only ${reg.surfaces.length} declared surfaces (floor ${FLOOR.surfaces})`);
  if (filesRead < FLOOR.filesRead) bad(`only ${filesRead} surface files could be read (floor ${FLOOR.filesRead}) — the scan is not seeing the code`);
  if (literalsScanned < FLOOR.literals) bad(`only ${literalsScanned} numeric literals were scanned (floor ${FLOOR.literals}) — a scan that finds nothing proves nothing`);

  // ── F. PENDING NUMBERS ARE RECORDED, NEVER GUESSED ──────────────────────────
  const pending = reg.pendingNumbers ?? [];
  if (!Array.isArray(pending)) {
    bad('pendingNumbers, when present, must be an array');
  } else {
    for (const p of pending) {
      const label = p.id || '(pending entry with no id)';
      for (const field of ['unit', 'meaning', 'whyNotKnown', 'whoSupplies', 'ownerFile', 'ownerSymbol', 'stateUntilSupplied']) {
        if (!p[field] || String(p[field]).trim() === '') bad(`${label}: pending number is missing ${field}`);
      }
      if (p.value !== undefined) {
        bad(`${label}: a PENDING number must NOT carry a value — that is how a guess gets in`);
      }
      if (seen.has(p.id)) {
        bad(`${label}: a number cannot be BOTH registered and pending — one or the other`);
      }
      if (p.ownerFile && !existsSync(path.join(ROOT, p.ownerFile))) {
        bad(`${label}: the owner file ${p.ownerFile} does not exist`);
      }
    }
    ok();
  }

  // ── G. DOC CURRENT ──────────────────────────────────────────────────────────
  if (!existsSync(DOC_PATH)) bad('docs/NUMBERS_REGISTER.md is missing — run node scripts/generate-numbers-register.mjs');
  else if (readFileSync(DOC_PATH, 'utf8') !== render(reg)) bad('docs/NUMBERS_REGISTER.md is STALE — re-run node scripts/generate-numbers-register.mjs');
  else ok();

  console.log('');
  console.log(`NUMBERS_REGISTER: ${pass} checks PASS, ${fail} FAIL (${reg.entries.length} entries, ${reg.surfaces.length} surfaces, ${literalsScanned} literals scanned)`);
  if (fail > 0) {
    console.log('NUMBERS_REGISTER: FAIL');
    process.exit(1);
  }
  console.log('NUMBERS_REGISTER: PASS');
}

main();
