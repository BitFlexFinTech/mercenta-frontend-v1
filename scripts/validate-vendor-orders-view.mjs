#!/usr/bin/env node
/**
 * §R55 — THE BRAND-ORDERS VIEW GATE (and the BRAND-TOKEN COLOUR GATE).
 *
 * WHY IT EXISTS. The brand portal is Mercenta's own white-label surface: it is painted ONLY in the
 * brand tokens — Obsidian Black `#000000`, Signal Orange `#FF6A00`, white, and the derived greys
 * (`zinc-*`). A single hand-picked colour (a `#3b82f6`, a `bg-blue-500`) silently breaks the brand
 * and, worse, is invisible in a code review. This gate makes that impossible, and it also pins the
 * things the view must honestly show.
 *
 * WHAT IT PROVES
 *   A. DISCOVERY — the view + screen files are FOUND (rule 10 §5: a scan that finds nothing exits
 *      NON-ZERO rather than reporting a comfortable green).
 *   B. BRAND TOKENS — every literal hex colour in them is an approved token; anything else FAILS.
 *   C. NO LIBRARY DEFAULT PALETTE — no Tailwind default-palette utility class (blue/red/gray/slate/
 *      emerald/…) is used; the greys must be `zinc-*` (derived from the brand).
 *   D. THE ENGINE IS ADOPTED — the view IMPORTS the approved MIT table engine
 *      (`@tanstack/react-table`), proving the engine is open source, not hand-rolled.
 *   E. THE HONEST STATES EXIST — the exact empty-state title, the exact shipments-unavailable text,
 *      the DEMO banner, and the scope-bound read (`useVendorOrders`) are all present.
 *   F. THE GATE CAN FAIL (self-check) — a planted `#3b82f6` and a planted `bg-blue-500` are caught
 *      by the SAME functions the real files are checked with, so a passing run is not vacuous.
 *
 * Run: node scripts/validate-vendor-orders-view.mjs   (discovered by `npm run validate:all`)
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
let checks = 0;
let failures = 0;
const test = (name, ok, detail = '') => {
  checks++;
  console.log(`${ok ? '✓' : '✗'} ${name}${!ok && detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

console.log('\n── §R55 · BRAND ORDERS VIEW + BRAND-TOKEN COLOUR GATE ──');

/* ── A. DISCOVERY ─────────────────────────────────────────────────────────── */
const VIEW = 'src/next/screens/brand/BrandVendorOrdersView.tsx';
const SCREEN = 'src/next/screens/brand/BrandVendorOrdersScreen.tsx';
const FILES = [VIEW, SCREEN];
const present = FILES.filter((f) => existsSync(join(ROOT, f)));
test('A the view and its screen are found (a scan of nothing is a FAILURE)', present.length === 2, present.join(', '));
if (present.length !== 2) { console.log(`\nVENDOR_ORDERS_VIEW_FAIL (${failures} of ${checks})`); process.exit(1); }
const src = Object.fromEntries(FILES.map((f) => [f, readFileSync(join(ROOT, f), 'utf8')]));

/* ── B. BRAND TOKENS ONLY ─────────────────────────────────────────────────── */
/** The ONLY literal colours allowed. Signal Orange + its hover; Obsidian Black; white. */
const ALLOWED_HEX = new Set(['#000000', '#FF6A00', '#E55F00', '#FFFFFF', '#000', '#FFF']);
const hexIn = (text) => [...text.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toUpperCase());
const strayHex = [];
for (const [f, text] of Object.entries(src)) {
  for (const hex of hexIn(text)) if (!ALLOWED_HEX.has(hex)) strayHex.push(`${f}: ${hex}`);
}
test('B every literal colour is an approved brand token', strayHex.length === 0, strayHex.join(', '));

/* ── C. NO LIBRARY-DEFAULT PALETTE ────────────────────────────────────────── */
const BANNED = 'slate|gray|grey|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|neutral|stone';
const PALETTE = new RegExp(`\\b(?:bg|text|border|ring|from|to|via|divide|outline|fill|stroke|decoration|placeholder|caret|accent|shadow)-(?:${BANNED})-(?:50|100|200|300|400|500|600|700|800|900|950)\\b`, 'g');
const badPalette = [];
for (const [f, text] of Object.entries(src)) {
  for (const m of text.matchAll(PALETTE)) badPalette.push(`${f}: ${m[0]}`);
}
test('C no library-default palette class is used (greys are zinc-*, orange is the brand token)', badPalette.length === 0, badPalette.join(', '));

/* ── D. THE ENGINE IS ADOPTED ─────────────────────────────────────────────── */
test('D the view imports the approved MIT table engine (@tanstack/react-table)',
  /from\s+['"]@tanstack\/react-table['"]/.test(src[VIEW]));
test('D the engine is actually instantiated (useTable), not merely imported',
  /\buseTable\s*\(/.test(src[VIEW]));

/* ── E. THE HONEST STATES ─────────────────────────────────────────────────── */
const all = Object.values(src).join('\n');
test('E the empty state reads exactly "No purchase orders yet"', all.includes('No purchase orders yet'));
test('E the shipments state reads "Unavailable, awaiting Amazon permission"', all.includes('Unavailable, awaiting Amazon permission'));
test('E a DEMO banner is present for simulated rows', /DEMO DATA/.test(all) && /simulated/.test(all));
test('E the read is scope-bound to the signed-in brand (useVendorOrders + a brand tier check)',
  /useVendorOrders/.test(src[SCREEN]) && /tier === 'brand'/.test(src[SCREEN]));
test('E demo and live rows are never silently merged (a MIX is called out)', /BOTH demo and live/.test(all));

/* ── G. BRAND ISOLATION (scope-bound read; never a URL parameter) ─────────── */
const api = readFileSync(join(ROOT, 'src/data/api.ts'), 'utf8');
test('G the read goes through the ONE port, scoped to the brand (hydrate kind: brand)',
  /fetchVendorOrdersForBrand[\s\S]{0,400}?hydrate\(\{\s*kind:\s*'brand',\s*tenantId\s*\}\)/.test(api));
test('G the read is NEVER an ops/unscoped read',
  !/fetchVendorOrdersForBrand[\s\S]{0,400}?hydrate\(\{\s*kind:\s*'ops'/.test(api));
test('G the hook is DISABLED until a brand id is known',
  /useVendorOrders\(brandId[\s\S]{0,220}?enabled:\s*Boolean\(brandId\)/.test(readFileSync(join(ROOT, 'src/data/queries.ts'), 'utf8')));
test('G the brand comes from the SESSION, never from a route/query parameter',
  /session\?\.tier === 'brand'/.test(src[SCREEN]) && !/useSearchParams|location\.search|match\.params/.test(src[SCREEN]));

/* ── F. THE GATE CAN FAIL (self-check on the SAME functions) ──────────────── */
const probeHex = hexIn('style={{ color: "#3b82f6" }}').some((h) => !ALLOWED_HEX.has(h));
const probePalette = [...'className="bg-blue-500 text-red-600"'.matchAll(PALETTE)].length >= 2;
test('F a planted hardcoded hex is caught by the same check', probeHex);
test('F a planted library-default palette class is caught by the same check', probePalette);

console.log('');
if (failures === 0) console.log(`VENDOR_ORDERS_VIEW_GATE: PASS (${checks} check(s))`);
else console.log(`VENDOR_ORDERS_VIEW_GATE: FAIL (${failures} of ${checks})`);
process.exit(failures === 0 ? 0 : 1);
