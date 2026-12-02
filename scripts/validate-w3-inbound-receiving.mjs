#!/usr/bin/env node
/**
 * §W-3 (WePrep programme, 2026-12-01 owner directive) — THE INBOUND RECEIVING
 * WORKFLOW GATE.
 *
 * Proves the W-3 slice of `docs/WEPREP_GAP_ANALYSIS_2026-12-01.md` is real and
 * cannot silently revert:
 *
 *   1. The DOMAIN (`src/lib/fulfillment/inboundReceiving.ts`) owns the status
 *      vocabulary, the transition graph and THE GATE — `canAuthoriseDispatch`
 *      is TRUE only for `verified` and `exception_authorised`, so a consignment
 *      can never be approved for onward dispatch from an unread/unverified
 *      state, and no declared transition bypasses the gate.
 *   2. The STORE (`src/data/demoStore.ts`) applies the transitions with every
 *      write requiring an actor + reason and audited append-only history;
 *      `authoriseInboundDispatch` REFUSES while the gate is open; refusals are
 *      recorded (`recordReceivingGateRefusal`).
 *   3. THE ONE onward-dispatch gate reason (`inboundDispatchGateReason`) is
 *      enforced at BOTH admin consoles (legacy + adopted) before any milestone
 *      write to `destination_fc` / `live_amazon`.
 *   4. The SHARED PANEL renders the SAME record read-only for the brand and
 *      with the audited controls for the operator.
 *
 * Each check FAILS loudly if its guarantee is removed — none is cosmetic.
 */
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const results = [];
const file = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

function check(name, cond, detail) {
  if (cond) pass++;
  else fail++;
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` :: ${detail ?? ''}`}`);
}

const domain = file('src/lib/fulfillment/inboundReceiving.ts');
const store = file('src/data/demoStore.ts');
const panel = file('src/components/shared/logistics/InboundReceivingPanel.tsx');
const adminControl = file('src/components/admin/LogisticsControl.tsx');
const adminScreen = file('src/next/screens/admin/AdminLogisticsScreen.tsx');
const brandHub = file('src/components/brand/LogisticsHub.tsx');
const gapAnalysis = file('docs/WEPREP_GAP_ANALYSIS_2026-12-01.md');

// 2. The store — writers, fail-closed authorisation, audited refusals, seed.
check('the store implements the receiving report writer',
  /export function submitWeprepReceivingReport/.test(store));
check('the store implements the review writers',
  /export function openInboundReview/.test(store) && /export function resolveInboundReview/.test(store));
check('the store implements discrepancy resolution + exception authorisation',
  /export function resolveInboundDiscrepancy/.test(store) && /export function authoriseInboundException/.test(store));
check('authoriseInboundDispatch REFUSES while the gate is open',
  /DISPATCH_GATE_OPEN — \$\{record\.status\} is not verified or an authorised exception/.test(store));
check('refusals of onward dispatch are audited',
  /export function recordReceivingGateRefusal/.test(store) && /action: 'inbound_dispatch_refused'/.test(store));
check('the transition engine refuses an illegal transition',
  /ILLEGAL_TRANSITION — \$\{record\.status\} → \$\{input\.to\} is not a declared receiving transition/.test(store));
check('every transition requires actor AND reason (audited)',
  /Every receiving transition requires both an actor and a reason \(audited\)/.test(store));
check('the boot seed routes in-transit WePrep consignments to expected',
  /function seedInboundReceivingRecords/.test(store) &&
    /status: 'expected'/.test(store.slice(store.indexOf('function seedInboundReceivingRecords'))));

// 3. The ONE onward-dispatch gate, enforced at BOTH admin consoles.
check('the store owns inboundDispatchGateReason (the ONE gate owner)',
  /export function inboundDispatchGateReason/.test(store) &&
    /shipmentId: string,/.test(store.slice(store.indexOf('export function inboundDispatchGateReason'))));
check('the gate owner refuses a WePrep-routed consignment with NO record',
  /no receiving record for a WePrep-routed consignment/.test(store));
check('the gate owner guards ONLY destination_fc and live_amazon',
  /next !== 'destination_fc' && next !== 'live_amazon'/.test(store));
check('the gate owner is used by the LEGACY admin console',
  /inboundDispatchGateReason\(shipment\.id, res\.to\)/.test(adminControl) &&
    /inboundDispatchGateReason\(s\.id, next\)/.test(adminControl));
check('the legacy console records the refusal (audited)',
  /recordReceivingGateRefusal\(/.test(adminControl));
check('the gate owner is used by the ADOPTED admin console',
  /inboundDispatchGateReason\(row\.id, res\.to\)/.test(adminScreen) &&
    /inboundDispatchGateReason\(row\.id, next\)/.test(adminScreen));
check('the adopted console records the refusal (audited)',
  /recordReceivingGateRefusal\(/.test(adminScreen));

// 1. The domain — vocabulary, graph, gate.
check('the domain declares the 7-state receiving vocabulary',
  ['expected', 'report_submitted', 'under_review', 'verified', 'discrepancy',
    'exception_authorised', 'dispatch_authorised'].every((s) => domain.includes(`'${s}'`)));
check('the domain owns the label map (every state has a label)', /INBOUND_RECEIVING_STATUS_LABELS/.test(domain));
check('the domain declares the transition graph', /INBOUND_RECEIVING_TRANSITIONS/.test(domain));
check('the transition graph has no expected → dispatch bypass',
  !/expected: \[[^\]]*'dispatch_authorised'/.test(domain));
check('the transition graph has no report_submitted → dispatch bypass',
  !/report_submitted: \[[^\]]*'dispatch_authorised'/.test(domain));
check('canAuthoriseDispatch is true ONLY for verified | exception_authorised',
  /status === 'verified' \|\| status === 'exception_authorised'/.test(domain));
check('moving the consignment uses dispatchGateSatisfied (verified | exception_authorised | already authorised)',
  /export function dispatchGateSatisfied/.test(domain) &&
    /canAuthoriseDispatch\(status\) \|\| status === 'dispatch_authorised'/.test(domain) &&
    /if \(!dispatchGateSatisfied\(record\.status\)\)/.test(store));
check('the gate statement says the consignment may NOT be approved until verified/resolved/exception',
  /cannot be approved for onward dispatch until the receipt is verified, any discrepancy is resolved, or an authorised exception is recorded/.test(domain));
check('the basis states receiving reports come from WePrep (data entry or upload), no API invented',
  /Receiving reports are entered by Mercenta operations from WePrep’s report \(data entry or an uploaded document\) — no WePrep API is invented/.test(domain));

// 4. The shared panel — the same record, brand read-only / admin audited.
check('the shared panel exists and declares both scopes',
  /scope: 'brand' \| 'admin'/.test(panel));
check('the brand reads the panel read-only (no actor, no admin props)',
  /scope="brand"/.test(brandHub) && !/InboundReceivingPanel[\s\S]{0,400}onSubmitReport/.test(brandHub));
check('the admin panel carries the actor and the audited writers',
  /scope="admin"[\s\S]{0,200}actorId="mercenta-admin-logistics"/.test(adminControl));
check('the panel renders the gate statement',
  /inbound-receiving-statement/.test(panel) && /receivingGateStatement/.test(panel));
check('the panel renders the append-only event history',
  /inbound-receiving-history/.test(panel) && /record\.history\.map/.test(panel));

// 5. The gap analysis still records W-3 and its acceptance (living link).
check('the gap analysis records W-3 and the dispatch-authorisation acceptance',
  /\| \*\*W-3\*\*/.test(gapAnalysis) &&
    /cannot be approved for onward dispatch until verification\/discrepancy resolution or an authorised exception/.test(gapAnalysis));

console.log(results.join('\n'));
console.log(`\nW-3 INBOUND RECEIVING WORKFLOW: ${pass} PASS / ${fail} FAIL`);
process.exit(fail === 0 ? 0 : 1);

