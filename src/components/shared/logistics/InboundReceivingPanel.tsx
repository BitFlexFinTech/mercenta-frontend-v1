/**
 * §W-3 (WePrep programme, 2026-12-01 owner directive) — THE INBOUND RECEIVING
 * PANEL.
 *
 * The ONE presentation of the receiving workflow (`src/lib/fulfillment/inboundReceiving.ts`
 * owns the rules; `src/data/demoStore.ts` holds the records), used by BOTH
 * workspaces so the brand and the operator read the same gate:
 *
 *   · `scope: 'brand'` — read-only. The status, the gate statement, the
 *     expected/reported count and the event history. NO control.
 *   · `scope: 'admin'`  — the same record plus the workflow controls. A control
 *     is present ONLY when the transition it performs is legal from the
 *     current state (a dead button is a placeholder). Every write carries an
 *     actor and a reason and is audited.
 *
 * The gate is enforced in the domain: a consignment may be approved for onward
 * dispatch only when its receipt is verified or an authorised exception is on
 * record. This panel never bypasses that rule and never asserts it is open.
 */
import { useState } from 'react';
import { Button, Input, Select, StatusBadge } from '@/components/ui';
import { ClipboardCheck, FileInput, ShieldCheck, XCircle } from 'lucide-react';
import {
  INBOUND_RECEIVING_BASIS,
  INBOUND_RECEIVING_STATUS_LABELS,
  INBOUND_RECEIVING_STATUS_TONES,
  receivingDiscrepancy,
  receivingGateStatement,
  type InboundReceivingRecord,
  type InboundReceivingReportSource,
  type InboundReceivingStatus,
} from '@/lib/fulfillment/inboundReceiving';

export interface InboundReceivingPanelProps {
  shipmentId: string;
  shipmentReference: string;
  /** The live record for the consignment; null when not tracked (fail closed). */
  record: InboundReceivingRecord | null;
  /** Whether the consignment routes through WePrep's receiving workflow. */
  routing: 'weprep_routed' | 'direct' | 'unknown';
  scope: 'brand' | 'admin';
  /** Admin only — the actor attributed to every recorded transition. */
  actorId?: string;
  onSubmitReport?: (input: {
    reportedUnits: number;
    conditionNotes?: string;
    reportReference?: string;
    reportSource: InboundReceivingReportSource;
    reason: string;
  }) => { ok: true } | { ok: false; error: string };
  onOpenReview?: (reason: string) => { ok: true } | { ok: false; error: string };
  onResolveReview?: (
    outcome: 'verified' | 'discrepancy',
    reason: string
  ) => { ok: true } | { ok: false; error: string };
  onResolveDiscrepancy?: (reason: string) => { ok: true } | { ok: false; error: string };
  onAuthoriseException?: (reason: string) => { ok: true } | { ok: false; error: string };
  onAuthoriseDispatch?: (reason: string) => { ok: true } | { ok: false; error: string };
}

const REPORT_SOURCES: { value: InboundReceivingReportSource; label: string }[] = [
  { value: 'we_prep_report', label: 'WePrep report reference' },
  { value: 'mercenta_data_entry', label: 'Mercenta data entry' },
  { value: 'uploaded_document', label: 'Uploaded document' },
];

function actionLabel(status: InboundReceivingStatus): string {
  switch (status) {
    case 'report_submitted':
      return 'Open Mercenta review';
    case 'under_review':
      return 'Resolve review';
    case 'verified':
      return 'Authorise onward dispatch';
    case 'discrepancy':
      return 'Resolve discrepancy';
    case 'exception_authorised':
      return 'Authorise onward dispatch';
    default:
      return '';
  }
}

/** The transitions legal from a status, in the order the operator expects. */
function legalActions(status: InboundReceivingStatus): InboundReceivingStatus[] {
  if (status === 'under_review') return ['verified', 'discrepancy'];
  if (status === 'discrepancy') return ['verified', 'exception_authorised'];
  if (status === 'report_submitted') return ['under_review'];
  if (status === 'verified' || status === 'exception_authorised') return ['dispatch_authorised'];
  return [];
}

export function InboundReceivingPanel({
  shipmentId,
  shipmentReference,
  record,
  routing,
  scope,
  actorId,
  onSubmitReport,
  onOpenReview,
  onResolveReview,
  onResolveDiscrepancy,
  onAuthoriseException,
  onAuthoriseDispatch,
}: InboundReceivingPanelProps) {
  const [reported, setReported] = useState('');
  const [conditionNotes, setConditionNotes] = useState('');
  const [reportReference, setReportReference] = useState('');
  const [reportSource, setReportSource] = useState<InboundReceivingReportSource>('we_prep_report');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<string | null>(null);

  function failOrClear(res: { ok: true } | { ok: false; error: string }): void {
    if (res.ok) {
      setResult(null);
      setReason('');
      setReported('');
      setConditionNotes('');
      setReportReference('');
    } else {
      setResult(res.error);
    }
  }

  function submitReport() {
    const units = Number(reported);
    if (!Number.isFinite(units) || units < 0 || !reason.trim() || !actorId || !onSubmitReport) return;
    failOrClear(
      onSubmitReport({
        reportedUnits: units,
        conditionNotes: conditionNotes.trim() || undefined,
        reportReference: reportReference.trim() || undefined,
        reportSource,
        reason,
      })
    );
  }

  function act(to: InboundReceivingStatus) {
    if (!reason.trim() || !actorId) return;
    if (to === 'under_review') {
      if (onOpenReview) failOrClear(onOpenReview(reason));
      return;
    }
    if (to === 'verified' || to === 'discrepancy') {
      if (onResolveReview) failOrClear(onResolveReview(to, reason));
      return;
    }
    if (to === 'dispatch_authorised') {
      if (onAuthoriseDispatch) failOrClear(onAuthoriseDispatch(reason));
      return;
    }
    if (to === 'exception_authorised') {
      if (onAuthoriseException) failOrClear(onAuthoriseException(reason));
    }
  }

  if (!record) {
    const message =
      routing === 'direct'
        ? 'This consignment is not routed through WePrep (brand-managed arrangement), so the receiving gate does not apply.'
        : 'No receiving record is on file for this consignment, so an onward-dispatch decision cannot be made (fail closed).';
    return (
      <div className="space-y-2" data-testid="inbound-receiving-panel">
        <p className="flex items-center gap-1.5 text-ds-label font-medium text-strong">
          <ClipboardCheck className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          WePrep receiving gate
        </p>
        <p className="text-ds-micro leading-relaxed text-muted" data-testid="inbound-receiving-not-applicable">
          {message}
        </p>
      </div>
    );
  }

  const status = record.status;
  const discrepancy =
    record.reportedUnits !== null
      ? receivingDiscrepancy(record.expectedUnits, record.reportedUnits)
      : null;
  const adminActions = scope === 'admin' && actorId ? legalActions(status) : [];
  const showSubmitForm = scope === 'admin' && actorId && status === 'expected';

  return (
    <div className="space-y-2.5" data-testid="inbound-receiving-panel">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-ds-label font-medium text-strong">
          <ShieldCheck className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
          WePrep receiving gate
        </span>
        <StatusBadge tone={INBOUND_RECEIVING_STATUS_TONES[status]} dataStatus={status}>
          {INBOUND_RECEIVING_STATUS_LABELS[status]}
        </StatusBadge>
      </div>

      <p
        className="text-ds-micro leading-relaxed text-muted"
        data-testid="inbound-receiving-statement"
      >
        {receivingGateStatement(status)}
      </p>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-ds-label">
        <div>
          <dt className="text-muted">Expected units</dt>
          <dd className="font-mono font-semibold text-strong" data-testid="inbound-receiving-expected">
            {record.expectedUnits}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Reported units</dt>
          <dd className="font-mono font-semibold text-strong" data-testid="inbound-receiving-reported">
            {record.reportedUnits === null ? '—' : record.reportedUnits}
          </dd>
        </div>
        {discrepancy && discrepancy.direction !== 'exact' && (
          <div className="col-span-2">
            <dt className="text-muted">Receiving discrepancy</dt>
            <dd className="font-mono font-semibold text-state-warning">
              {discrepancy.direction === 'over' ? 'Over' : 'Short'} by {discrepancy.units} units
              {record.conditionNotes ? ` — ${record.conditionNotes}` : ''}
            </dd>
          </div>
        )}
        {record.reportReference && (
          <div className="col-span-2">
            <dt className="text-muted">Report reference</dt>
            <dd className="font-mono text-strong">{record.reportReference}</dd>
          </div>
        )}
        <div className="col-span-2">
          <dt className="text-muted">Consignment</dt>
          <dd className="font-mono text-strong">{shipmentReference}</dd>
        </div>
      </dl>


      {record.history.length > 0 && (
        <ol
          className="space-y-1 border-t border-hairline pt-2"
          data-testid="inbound-receiving-history"
        >
          {record.history.map((event, idx) => (
            <li key={idx} className="text-ds-micro leading-snug text-muted">
              <span className="font-mono text-faint">
                {event.at.slice(0, 16).replace('T', ' ')}
              </span>{' '}
              <span className="font-medium text-strong">
                {INBOUND_RECEIVING_STATUS_LABELS[event.from]} →{' '}
                {INBOUND_RECEIVING_STATUS_LABELS[event.to]}
              </span>{' '}
              · {event.actorId} — {event.reason}
            </li>
          ))}
        </ol>
      )}

      <p className="text-ds-micro leading-relaxed text-faint">{INBOUND_RECEIVING_BASIS}</p>

      {showSubmitForm && (
        <div
          className="rounded-ds-md border border-hairline bg-tint p-2.5"
          data-testid="inbound-receiving-admin"
        >
          <p className="flex items-center gap-1.5 text-ds-label font-medium text-strong">
            <FileInput className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            Record WePrep&rsquo;s receiving report
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            <Input
              label="Reported units received"
              type="number"
              min={0}
              step={1}
              value={reported}
              onChange={(e) => setReported(e.target.value)}
              dataTestid="inbound-receiving-units"
            />
            <Input
              label="Report reference / file name"
              value={reportReference}
              onChange={(e) => setReportReference(e.target.value)}
              dataTestid="inbound-receiving-ref"
            />
            <Input
              label="Condition notes (over/short/damaged)"
              value={conditionNotes}
              onChange={(e) => setConditionNotes(e.target.value)}
              dataTestid="inbound-receiving-notes"
            />
            <div>
              <label
                className="mb-1 block text-ds-micro text-muted"
                htmlFor="inbound-receiving-source"
              >
                Report source
              </label>
              <Select
                id="inbound-receiving-source"
                value={reportSource}
                onChange={(e) =>
                  setReportSource(e.target.value as InboundReceivingReportSource)
                }
                ariaLabel="Receiving report source"
                options={REPORT_SOURCES.map((s) => ({ value: s.value, label: s.label }))}
              />
            </div>
            <div className="md:col-span-2">
              <Input
                label="Reason (audited)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                dataTestid="inbound-receiving-reason"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Button
              size="sm"
              onClick={submitReport}
              disabled={!reported || !reason.trim() || !actorId}
              data-testid="inbound-receiving-submit"
            >
              Record receiving report
            </Button>
            {result && <span className="text-ds-micro text-muted">{result}</span>}
          </div>
        </div>
      )}



      {adminActions.length > 0 && !showSubmitForm && (
        <div
          className="rounded-ds-md border border-hairline bg-tint p-2.5"
          data-testid="inbound-receiving-admin"
        >
          <p className="flex items-center gap-1.5 text-ds-label font-medium text-strong">
            <ShieldCheck className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            {actionLabel(status)}
          </p>
          <div className="mt-2">
            <Input
              label="Reason (audited)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              dataTestid="inbound-receiving-reason"
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {adminActions.map((to) => {
              const label =
                to === 'verified'
                  ? status === 'discrepancy'
                    ? 'Discrepancy resolved — verified'
                    : 'Resolve review — verified'
                  : to === 'discrepancy'
                    ? 'Record discrepancy'
                    : to === 'exception_authorised'
                      ? 'Authorise exception'
                      : to === 'dispatch_authorised'
                        ? 'Authorise onward dispatch'
                        : actionLabel(to);
              const testId =
                to === 'under_review'
                  ? 'inbound-receiving-open-review'
                  : to === 'verified'
                    ? status === 'discrepancy'
                      ? 'inbound-receiving-resolve-discrepancy'
                      : 'inbound-receiving-verify'
                    : to === 'discrepancy'
                      ? 'inbound-receiving-flag-discrepancy'
                      : to === 'exception_authorised'
                        ? 'inbound-receiving-authorise-exception'
                        : 'inbound-receiving-authorise-dispatch';
              return (
                <Button
                  key={to}
                  size="sm"
                  onClick={() => act(to)}
                  disabled={!reason.trim() || !actorId}
                  data-testid={testId}
                  variant={to === 'exception_authorised' ? 'secondary' : undefined}
                >
                  {to === 'exception_authorised' ? (
                    <XCircle className="mr-1 h-3 w-3" aria-hidden="true" />
                  ) : undefined}
                  {label}
                </Button>
              );
            })}
            {result && <span className="text-ds-micro text-muted">{result}</span>}
          </div>
        </div>
      )}
    </div>
  );
}

