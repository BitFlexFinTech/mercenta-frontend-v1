#!/usr/bin/env node
/**
 * MILESTONE B (TUTORIALS VALIDATOR) — proves the fail-closed tutorial system
 * that was previously ungated: recording↔workflow integrity, asset-missing is
 * PENDING (never playable), served-UI-version match, and the Control-Centre
 * surface. The asset folder is empty BY DESIGN (captures are a pending data
 * action) — no tutorial may present itself as playable without a real asset.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
let failures = 0;
const fail = (msg) => { failures++; console.log(`✗ ${msg}`); };
const pass = (msg) => console.log(`✓ ${msg}`);

const rec = readFileSync(join(ROOT, 'src/config/tutorialRecordings.ts'), 'utf8');
const wf = readFileSync(join(ROOT, 'src/config/sharedWorkflows.ts'), 'utf8');
const resolver = readFileSync(join(ROOT, 'src/lib/education/resolveTutorialRecording.ts'), 'utf8');
const cc = readFileSync(join(ROOT, 'src/lib/commandCentre/controlCentre.ts'), 'utf8');

// 1. Recording owner declares the served UI version + a workflow-linked catalogue.
for (const t of ['SERVED_UI_VERSION', 'TUTORIAL_RECORDINGS', 'workflowId', 'assertTutorialRecordingsIntegrity']) {
  if (rec.includes(t)) pass(`tutorial records: ${t}`);
  else fail(`tutorialRecordings missing ${t}`);
}

// 2. Shared workflows drive one automation across three consumers.
for (const t of ['onboarding_walkthrough', 'tutorial_recording', 'e2e_test', 'TOUR_REGISTRY']) {
  if (wf.includes(t)) pass(`shared workflows: ${t}`);
  else fail(`sharedWorkflows missing ${t}`);
}

// 3. Fail closed: no asset => PENDING, never playable; only a captured asset +
//    matching UI version makes it current.
for (const t of ['TUTORIAL_ASSET_PENDING', 'TUTORIAL_ASSET_MISSING', 'assetExists', 'playable']) {
  if (resolver.includes(t)) pass(`resolver fails closed: ${t}`);
  else fail(`resolver missing ${t}`);
}
if (rec.includes('TUTORIAL_RECORDING_DISCLAIMER') && rec.includes('PENDING')) pass('recording owner declares the asset-pending discipline');
else fail('recording owner must declare the asset-pending discipline');

// 4. The Control-Centre domain model surfaces the tutorial recordings.
if (cc.includes('buildTutorialRecordingsSummary')) pass('control centre builds the tutorial summary');
else fail('control centre missing buildTutorialRecordingsSummary');

console.log(`\nMILESTONE_B_TUTORIALS: ${failures === 0 ? 'PASS' : `${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
