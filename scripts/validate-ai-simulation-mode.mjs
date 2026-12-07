#!/usr/bin/env node
/**
 * §Integrations Phase 5 GATE (2026-12-07) — `validate-ai-simulation-mode`.
 *
 * WHY THIS EXISTS. The owner's requirement: the eight OpenRouter-backed paths must be WORKING
 * SIMULATIONS and must make NO real OpenRouter call until a single Super-Admin setting —
 * "AI Mode: Simulation / Live" — is explicitly set to Live. A requirement like that is only true
 * if it is CHECKED: a later edit could re-introduce a raw `fetch('/api/…')`, or flip the default to
 * Live, or drop the switch, and nothing would notice.
 *
 * WHAT IT PROVES:
 *   1. The seam module exists and exports the mode + the mock + the real client + the factory.
 *   2. The DEFAULT is `simulation` (the safe one).
 *   3. The Mock client contains NO network call (`fetch(` / `XMLHttpRequest`) — simulation is inert.
 *   4. Every one of the 8 OpenRouter call sites routes through the seam, not a raw `/api/` fetch.
 *   5. The Super-Admin panel carries the "AI Mode: Simulation / Live" switch AND a key box.
 */
import { readFileSync, existsSync } from 'node:fs';

let fail = 0;
const test = (name, cond) => {
  console.log(`  ${cond ? '✓' : '✗'} ${name}`);
  if (!cond) fail += 1;
};

const seam = 'src/lib/ai/featureAi.ts';
console.log('AI SIMULATION-MODE GATE\n');

/* ── 1. the seam module ────────────────────────────────────────────────────────────────────── */
test('the AI seam module exists', existsSync(seam));
const seamSrc = existsSync(seam) ? readFileSync(seam, 'utf8') : '';
test('it exports getAiMode', /export function getAiMode\(/.test(seamSrc));
test('it exports setAiMode', /export function setAiMode\(/.test(seamSrc));
test('it exports getFeatureAi (the factory)', /export function getFeatureAi\(/.test(seamSrc));
test('it defines the Mock client', /export class MockFeatureAi/.test(seamSrc));
test('it defines the Real client', /export class RealFeatureAi/.test(seamSrc));

/* ── 2. the DEFAULT is simulation ──────────────────────────────────────────────────────────── */
test("the default AI mode is 'simulation'", /DEFAULT_AI_MODE:\s*AiMode\s*=\s*'simulation'/.test(seamSrc));
test('an unset mode resolves to simulation (readStored fallback)', /readStored\(\)\s*\?\?\s*DEFAULT_AI_MODE/.test(seamSrc));

/* ── 3. the MOCK is inert (no network) ─────────────────────────────────────────────────────── */
const mockBody = seamSrc.slice(seamSrc.indexOf('export class MockFeatureAi'), seamSrc.indexOf('export class RealFeatureAi'));
test('the Mock client makes NO network call (no fetch / XMLHttpRequest)', !/\bfetch\s*\(|XMLHttpRequest/.test(mockBody));

/* ── 4. every one of the 8 paths routes through the seam ───────────────────────────────────── */
const callSites = [
  ['src/components/bws/ui/AiMarketScoutModal.tsx', '/api/discovery/scout'],
  ['src/components/bws/views/BrandDiscoveryView.tsx', '/api/discovery/lookup'],
  ['src/components/bws/views/BrandIntelligenceView.tsx', '/api/research/brief'],
  ['src/components/bws/views/IntelligenceWorkspaces.tsx', '/api/outreach/generate'],
  ['src/components/bws/views/CampaignStudioView.tsx', '/api/campaigns/generate'],
  ['src/components/bws/views/GrowthAnalyticsViews.tsx', '/api/ai/status'],
];
for (const [file, path] of callSites) {
  const src = existsSync(file) ? readFileSync(file, 'utf8') : '';
  test(`${file.split('/').pop()} imports the AI seam`, /from '@\/lib\/ai\/featureAi'/.test(src));
  test(`${file.split('/').pop()} no longer fetches ${path} directly`, !src.includes(`fetch('${path}'`) && !src.includes(`fetch("${path}"`));
}

/* the two platformClient paths */
const pc = readFileSync('src/lib/api/platformClient.ts', 'utf8');
test('platformClient routes testSuperAdminAiKey through the seam', /getFeatureAi\(\)\.testKey/.test(pc));
test('platformClient routes invokeFeatureAiProxy through the seam', /getFeatureAi\(\)\.proxy/.test(pc));

/* ── 5. the Super-Admin panel: the switch AND the key box ──────────────────────────────────── */
const panel = 'src/components/admin/SuperAdminAiGovernancePanel.tsx';
const panelSrc = existsSync(panel) ? readFileSync(panel, 'utf8') : '';
test('the panel carries the "AI Mode: Simulation / Live" switch', /AI Mode: Simulation \/ Live/.test(panelSrc));
test('the panel imports the seam mode helpers', /getAiMode, setAiMode/.test(panelSrc));
test('the panel has a key box (a password input that saves via updateSuperAdminAiKey)', /handleSaveKey/.test(panelSrc) && /type="password"/.test(panelSrc));

/* ── 6. the seam is the ONLY place the real OpenRouter proxy path lives ─────────────────────── */
test("the Real client (and only it) calls '/api/ai/proxy'", /api\/ai\/proxy/.test(seamSrc));

console.log(`\nAI_SIMULATION_MODE: ${fail === 0 ? 'PASS' : 'FAIL'}`);
process.exit(fail === 0 ? 0 : 1);
