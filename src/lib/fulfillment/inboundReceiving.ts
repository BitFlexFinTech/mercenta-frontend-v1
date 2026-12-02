/**
 * §W-3 (WePrep programme, 2026-12-01 owner directive) — THE INBOUND RECEIVING
 * WORKFLOW DOMAIN.
 *
 * WHAT THIS MODULE OWNS
 * ----------------------
 * The receiving workflow for consignments Mercenta fulfils through WePrep (the
 * `mercenta_managed_via_weprep` arrangement): an EXPECTED shipment is received
 * against WePrep's receiving report, reviewed by Mercenta, and MAY NOT be
 * approved for onward dispatch until the receipt is verified, any discrepancy is
 * resolved, or an authorised exception is recorded.
 *
 *   expected → report_submitted → under_review → verified → dispatch_authorised
 *                                              ↘ discrepancy → verified (resolved)
 *                                                           ↘ exception_authorised → dispatch_authorised
 *
 * FAIL CLOSED, ALWAYS:
 *   · `canAuthoriseDispatch` is TRUE only for `verified` and
 *     `exception_authorised` — an unread, unreviewed or unresolved state is
 *     NEVER dispatch-authorised.
 *   · A transition the table does not declare is REFUSED by every writer
 *     (`INBOUND_RECEIVING_TRANSITIONS` is the ONE owner of the graph).
 *   · An expected figure is never invented here: `expectedUnitsForPo` is the
 *     sum of the purchase order's OWN line-item quantities.
 *   · The receiving report source is recorded (`we_prep_report` /
 *     `mercenta_data_entry` / `uploaded_document`) — no WePrep API is assumed.
 *
 * PURITY: this module is pure — no clock, no randomness, no store access. The
 * store (`src/data/demoStore.ts`) applies the transitions; the surfaces render
 * them.
 */

/** The receiving workflow's engine states, declared ONCE. */
export type InboundReceivingStatus =
  | 'expected'
  | 'report_submitted'
  | 'under_review'
  | 'verified'
  | 'discrepancy'
  | 'exception_authorised'
  | 'dispatch_authorised';

export const INBOUND_RECEIVING_STATUS_LABELS: Record<InboundReceivingStatus, string> = {
  expected: 'Expected at WePrep',
  report_submitted: 'Receiving report submitted',
  under_review: 'Under Mercenta review',
  verified: 'Verified — no open discrepancy',
  discrepancy: 'Discrepancy — needs resolution or authorised exception',
  exception_authorised: 'Exception authorised',
  dispatch_authorised: 'Dispatch authorised',
};

/** Status-badge tone per state (the canonical presentation map). */
export const INBOUND_RECEIVING_STATUS_TONES: Record<
  InboundReceivingStatus,
  'info' | 'warning' | 'success' | 'danger'
> = {
  expected: 'info',
  report_submitted: 'info',
  under_review: 'warning',
  verified: 'success',
  discrepancy: 'danger',
  exception_authorised: 'warning',
  dispatch_authorised: 'success',
};

/** The ONE transition graph. A state not listed as a target is refused. */
export const INBOUND_RECEIVING_TRANSITIONS: Record<
  InboundReceivingStatus,
  readonly InboundReceivingStatus[]
> = {
  expected: ['report_submitted'],
  report_submitted: ['under_review'],
  under_review: ['verified', 'discrepancy'],
  verified: ['dispatch_authorised'],
  discrepancy: ['verified', 'exception_authorised'],
  exception_authorised: ['dispatch_authorised'],
  dispatch_authorised: [],
};

/** Is `from → to` a declared transition (fail-closed predicate)? */
export function canTransitionInboundReceiving(
  from: InboundReceivingStatus | string,
  to: InboundReceivingStatus | string
): boolean {
  const targets = INBOUND_RECEIVING_TRANSITIONS[from as InboundReceivingStatus];
  if (!targets) return false;
  return targets.includes(to as InboundReceivingStatus);
}

/**
 * THE GATE. A consignment may be approved for onward dispatch ONLY when its
 * receipt is verified or an authorised exception is recorded. Every other
 * state — including an unread one — is REFUSED.
 */
export function canAuthoriseDispatch(
  status: InboundReceivingStatus | string
): boolean {
  return status === 'verified' || status === 'exception_authorised';
}

/** TRUE while the consignment may NOT be approved for onward dispatch. */
export function receivingGateOpen(
  status: InboundReceivingStatus | string
): boolean {
  return !canAuthoriseDispatch(status);
}

/**
 * TRUE when an ONWARD-DISPATCH ACTION may move the consignment: the receipt is
 * verified, an authorised exception is on record, OR dispatch was already
 * authorised (the status literally says so). Deliberately separate from
 * `canAuthoriseDispatch`, which is the precondition for GRANTING the
 * authorisation; this is the precondition for MOVING the consignment.
 */
export function dispatchGateSatisfied(
  status: InboundReceivingStatus | string
): boolean {
  return canAuthoriseDispatch(status) || status === 'dispatch_authorised';
}

/** One append-only transition event on a receiving record. */
export interface InboundReceivingEvent {
  at: string;
  from: InboundReceivingStatus;
  to: InboundReceivingStatus;
  actorId: string;
  reason: string;
}

/** The source of the WePrep receiving report — never assumed to be an API. */
export type InboundReceivingReportSource =
  | 'we_prep_report'
  | 'mercenta_data_entry'
  | 'uploaded_document';

/** The per-consignment receiving record (append-only history). */
export interface InboundReceivingRecord {
  shipmentId: string;
  /** The expected unit count at record creation — the PO's OWN line-item total. */
  expectedUnits: number;
  /** What the receiving report says actually arrived (once submitted). */
  reportedUnits: number | null;
  /** Over/short/damaged notes from the receiving report. */
  conditionNotes: string | null;
  /** The WePrep report reference or uploaded-document name. */
  reportReference: string | null;
  reportSource: InboundReceivingReportSource | null;
  status: InboundReceivingStatus;
  updatedAt: string;
  /** The authorisation record, present once dispatch is authorised. */
  authorisation: { actorId: string; reason: string; at: string } | null;
  history: InboundReceivingEvent[];
}

/** The one operator-facing statement of the gate (always present). */
export function receivingGateStatement(
  status: InboundReceivingStatus | string
): string {
  switch (status) {
    case 'expected':
      return 'The consignment is expected at WePrep and no receiving report has been recorded. It cannot be approved for onward dispatch until WePrep’s receiving report is entered and verified.';
    case 'report_submitted':
      return 'WePrep’s receiving report has been recorded. Mercenta must review it before the consignment can be approved for onward dispatch.';
    case 'under_review':
      return 'Mercenta review is in progress. The consignment cannot be approved for onward dispatch until the review resolves to verified or records a discrepancy.';
    case 'verified':
      return 'The receiving report was reviewed and verified with no open discrepancy. The consignment may now be authorised for onward dispatch.';
    case 'discrepancy':
      return 'An unreconciled discrepancy is open. Onward dispatch is blocked until the discrepancy is resolved (verified) or an authorised exception is recorded.';
    case 'exception_authorised':
      return 'The open discrepancy is covered by an authorised exception. The consignment may now be authorised for onward dispatch.';
    case 'dispatch_authorised':
      return 'Dispatch authorisation is granted. The consignment may be dispatched onward to its destination fulfilment centre.';
    default:
      return 'The receiving state is unread, so an onward-dispatch decision cannot be made (fail closed).';
  }
}

/** The stated basis of the workflow — rendered wherever the gate is shown. */
export const INBOUND_RECEIVING_BASIS =
  'Inbound receiving workflow for consignments Mercenta fulfils through WePrep: an expected shipment is received against WePrep’s receiving report, reviewed by Mercenta, and cannot be approved for onward dispatch until the receipt is verified, any discrepancy is resolved, or an authorised exception is recorded. Receiving reports are entered by Mercenta operations from WePrep’s report (data entry or an uploaded document) — no WePrep API is invented.';

/** Classify a received count against the expected count (over/short/exact). */
export function receivingDiscrepancy(
  expectedUnits: number,
  reportedUnits: number
): { units: number; direction: 'over' | 'short' | 'exact' } {
  const diff = reportedUnits - expectedUnits;
  if (diff === 0) return { units: 0, direction: 'exact' };
  return { units: Math.abs(diff), direction: diff > 0 ? 'over' : 'short' };
}

/** The expected unit count for a consignment = its PO's OWN line-item total. */
export function expectedUnitsForPo(
  lineItems: readonly { quantity: number }[]
): number {
  return lineItems.reduce((sum, item) => sum + item.quantity, 0);
}


