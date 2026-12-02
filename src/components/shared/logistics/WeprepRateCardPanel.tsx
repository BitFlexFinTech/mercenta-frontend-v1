/**
 * §W-4 (WePrep programme, 2026-12-01 owner directive) — THE WEPREP RATE CARD
 * PANEL.
 *
 * THE ONE presentation of `src/config/weprepRateCard.ts` (the figures
 * transcribed from the supplied SLA) plus the admin-maintained overrides
 * (`src/lib/fulfillment/weprepPricing.ts` + the demo store writers), used by
 * BOTH workspaces so the brand and the operator read the same derived record:
 *
 *   · `scope: 'brand'` — read-only. Every line with its card figure, the
 *     document citation, POA ("price on application") lines shown as POA
 *     (never a number), "From £" lines shown as starting prices, and the
 *     minimum-spend note. No control, no override history.
 *   · `scope: 'admin'`  — the same record plus the MAINTENANCE control: an
 *     operator records a price override for a declared line with an
 *     effective-from date, an actor and a reason (audited). History is
 *     append-only. Estimates built from these rates are never confirmed.
 *
 * Nothing here invents a number: every figure comes from the SSOT and the
 * store, and a POA line has no price to show.
 */
import { useState } from 'react';
import { Button, Input, Select, StatusBadge } from '@/components/ui';
import { FileText, PlusCircle, ShieldCheck } from 'lucide-react';
import {
  WEPREP_RATE_CARD,
  WEPREP_RATE_CATEGORY_LABELS,
  getWeprepRateLine,
  type WeprepRateCategory,
  type WeprepRateLine,
} from '@/config/weprepRateCard';
import {
  WEPREP_RATE_CARD_EFFECTIVE_FROM,
  weprepRateForDate,
  type WeprepRateOverride,
} from '@/lib/fulfillment/weprepPricing';

export interface WeprepRateCardPanelProps {
  scope: 'brand' | 'admin';
  /** The live override list (from the canonical store via the query hook). */
  overrides: WeprepRateOverride[];
  /** Admin only — the actor attributed to a recorded override. */
  actorId?: string;
  /** Admin only — the canonical store writer (so the panel owns its writes). */
  onRecordOverride?: (input: {
    lineId: string;
    priceGbp: number;
    effectiveFrom: string;
    reason: string;
  }) => { ok: true } | { ok: false; error: string };
}

/** Render a price exactly as the card states it — never a hidden number. */
function weprepRatePriceText(
  kind: WeprepRateLine['kind'],
  priceGbp: number | null
): string {
  if (priceGbp === null) return 'POA';
  const amount = `£${priceGbp.toFixed(2)}`;
  return kind === 'from' ? `From ${amount}` : amount;
}

/** The lines array typed as the interface (the const-literal union hides optionals). */
const RATE_LINES: readonly WeprepRateLine[] = WEPREP_RATE_CARD.lines;
/** The card's categories in document order, for the grouped render. */
const CATEGORY_ORDER: WeprepRateCategory[] = [
  'container_rates',
  'vendor_prep',
  'd2c_fulfilment',
  'd2c_returns',
  'works',
  'transport_courier',
  'storage',
  'monthly',
];

export function WeprepRateCardPanel({
  scope,
  overrides,
  actorId,
  onRecordOverride,
}: WeprepRateCardPanelProps) {
  const [selectedLine, setSelectedLine] = useState<string>('');
  const [price, setPrice] = useState('');
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [reason, setReason] = useState('');
  const [result, setResult] = useState<string | null>(null);

  function submitOverride() {
    if (!selectedLine || !onRecordOverride || !actorId) return;
    const priceGbp = Number(price);
    const res = onRecordOverride({
      lineId: selectedLine,
      priceGbp,
      effectiveFrom,
      reason,
    });
    if (res.ok) {
      setResult(`Recorded — ${getWeprepRateLine(selectedLine).service} from ${effectiveFrom}.`);
      setPrice('');
      setEffectiveFrom('');
      setReason('');
      setSelectedLine('');
    } else {
      setResult(res.error);
    }
  }

  return (
    <div data-testid={`weprep-rate-card-${scope}`} className="space-y-3">
      {/* The source citation — every figure below traces to this document. */}
      <div className="rounded-ds-md border border-hairline bg-tint p-2.5">
        <p className="flex items-start gap-1.5 text-ds-micro leading-relaxed text-muted">
          <FileText className="mt-px h-3 w-3 flex-shrink-0 text-muted" aria-hidden="true" />
          <span>
            Source: {WEPREP_RATE_CARD.source.document}. {WEPREP_RATE_CARD.source.section} (
            {WEPREP_RATE_CARD.source.period}). All prices are ex VAT. Copy held at{' '}
            <span className="font-mono">{WEPREP_RATE_CARD.source.copy}</span>.
          </span>
        </p>
      </div>

      {CATEGORY_ORDER.map((category) => (
        <div key={category} className="rounded-ds-md border border-hairline p-2.5">
          <p className="text-ds-label font-medium text-strong">
            {WEPREP_RATE_CATEGORY_LABELS[category]}
          </p>
          <ul className="mt-1.5 space-y-1">
            {RATE_LINES.filter((line) => line.category === category).map((line) => {
                const rate = weprepRateForDate(line.id, '2099-12-31', overrides);
                const overridden = rate.source === 'admin_override';
                return (
                  <li
                    key={line.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
                  >
                    <div className="min-w-0">
                      <span className="text-ds-body text-strong">{line.service}</span>
                      {line.note && (
                        <span className="ml-1.5 text-ds-micro text-faint">· {line.note}</span>
                      )}
                      <span className="ml-1.5 text-ds-micro text-muted">({line.unit})</span>
                      {line.fluctuates && (
                        <span className="ml-1 text-ds-micro text-faint">*</span>
                      )}
                      {overridden && (
                        <StatusBadge tone="info">admin from {rate.effectiveFrom}</StatusBadge>
                      )}
                    </div>
                    <span className="font-mono text-ds-body text-strong">
                      {weprepRatePriceText(rate.kind, rate.priceGbp)}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}

      <p className="text-ds-micro leading-relaxed text-muted" data-testid={`weprep-rate-note-${scope}`}>
        {WEPREP_RATE_CARD.notes.join(' ')}
      </p>

      {scope === 'admin' && (
        <div
          className="rounded-ds-md border border-hairline bg-tint p-2.5"
          data-testid="weprep-rate-admin-maintenance"
        >
          <p className="flex items-center gap-1.5 text-ds-label font-medium text-strong">
            <ShieldCheck className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
            Maintain a rate (recorded, effective-dated, audited)
          </p>
          <p className="mt-1 text-ds-micro leading-relaxed text-muted">
            Record an admin-maintained override for a declared rate line. The card baseline is never
            mutated — this adds a new effective-dated price, and the rate applicable at any date is
            the latest override on or before it. An estimate built from it is never a confirmed
            charge.
          </p>
          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-ds-micro text-muted" htmlFor="weprep-rate-line">
                Rate line
              </label>
              <Select
                id="weprep-rate-line"
                value={selectedLine}
                onChange={(e) => setSelectedLine(e.target.value)}
                ariaLabel="WePrep rate line"
                options={[
                  { value: '', label: 'Select a line…' },
                  ...RATE_LINES.filter((l) => l.kind !== 'poa').map((l) => ({
                    value: l.id,
                    label: l.service,
                  })),
                ]}
              />
            </div>
            <div>
              <Input
                label="Override price (GBP, ex VAT)"
                type="number"
                min={0}
                step={0.01}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                dataTestid="weprep-rate-price"
              />
            </div>
            <div>
              <Input
                label="Effective from (YYYY-MM-DD)"
                type="text"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                placeholder="2026-01-01"
                dataTestid="weprep-rate-effective"
              />
            </div>
            <div>
              <Input
                label="Reason (audited)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                dataTestid="weprep-rate-reason"
              />
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <Button
              size="sm"
              onClick={submitOverride}
              disabled={!selectedLine || !price || !effectiveFrom || !reason.trim() || !actorId}
            >
              <PlusCircle className="mr-1 h-3 w-3" />
              Record override
            </Button>
            {result && <span className="text-ds-micro text-muted">{result}</span>}
          </div>
        </div>
      )}
    </div>
  );
}