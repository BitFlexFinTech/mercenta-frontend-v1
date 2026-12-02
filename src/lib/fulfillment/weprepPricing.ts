/**
 * §W-4 (WePrep programme, 2026-12-01 owner directive) — THE WEPREP PRICING
 * DOMAIN.
 *
 * WHAT THIS MODULE OWNS
 * ---------------------
 * The rate card FIGURES live in `src/config/weprepRateCard.ts` (transcribed
 * from the supplied SLA — nothing invented). THIS module owns the pricing
 * RULES that use them:
 *
 *   1. `weprepRateForDate` — the rate applicable to a rate line at a given
 *      date. Admin-maintained overrides (with an effective-from date) resolve
 *      against the card baseline: the latest override whose effective date is
 *      on or before the queried date wins; otherwise the card's own value.
 *      Thus "the rate applicable at shipment time is identifiable".
 *   2. `estimateWeprepCharges` — an ESTIMATE built from card rates. A POA
 *      ("price on application") line has no number, so it cannot be estimated:
 *      its line total is `null` and `estimated` is false — an estimate is
 *      NEVER presented as a confirmed charge.
 *   3. `reconcileWeprepCharges` — estimated-vs-actual, line by line. The
 *      actual figures come from a recorded WePrep charge (data-entry/upload —
 *      no API is invented); the reconciliation reports each line's variance
 *      and flags a line that appears in one side only, so estimates are never
 *      quietly confirmed and actuals are never silently assumed.
 *
 * FAIL CLOSED — an undeclared rate line is REFUSED (never a zero, never a
 * guess); an override with an invalid date never resolves; a POA line never
 * gets a number.
 */
import {
  WEPREP_RATE_CARD,
  getWeprepRateLine,
  type WeprepRateKind,
} from '@/config/weprepRateCard';

/** The card's own effective-from date (the "Mercenta Partners 2026" card). */
export const WEPREP_RATE_CARD_EFFECTIVE_FROM = '2026-01-01';

/**
 * An ADMIN-maintained price override: a new price for a rate line, effective
 * from a declared date, attributed to an actor with a reason. History is
 * append-only — an override is never silently replaced, only superseded.
 */
export interface WeprepRateOverride {
  lineId: string;
  /** The overriding price in GBP (ex VAT). The card kind is preserved. */
  priceGbp: number;
  /** Effective-from date, ISO `YYYY-MM-DD`. The override applies ON this date. */
  effectiveFrom: string;
  actorId: string;
  reason: string;
  recordedAt: string;
}

/** The resolved rate for a line at a date, with its source made explicit. */
export interface WeprepRateAtDate {
  lineId: string;
  kind: WeprepRateKind;
  /** `null` ONLY for POA lines — there is no number to show. */
  priceGbp: number | null;
  /** Whether the figure comes from the card or from an admin override. */
  source: 'rate_card' | 'admin_override';
  /** The effective-from date of the resolved card/override pricing. */
  effectiveFrom: string;
  /** The card's "*Subject to fluctuations" marker (card lines only). */
  fluctuates?: boolean;
}

/**
 * Resolve the rate applicable to a line at a date. The latest admin override
 * with `effectiveFrom <= date` wins; otherwise the card baseline. An unknown
 * date format is REFUSED — a malformed date must never silently resolve.
 */
export function weprepRateForDate(
  lineId: string,
  date: string,
  overrides: readonly WeprepRateOverride[]
): WeprepRateAtDate {
  const line = getWeprepRateLine(lineId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error(`Invalid date "${date}" — a rate is never resolved against a malformed date.`);
  }
  const applicable = overrides
    .filter((o) => o.lineId === line.id)
    .filter((o) => /^\d{4}-\d{2}-\d{2}$/.test(o.effectiveFrom) && o.effectiveFrom <= date)
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0));
  const latest = applicable[applicable.length - 1];
  if (latest) {
    return {
      lineId: line.id,
      kind: 'fixed',
      priceGbp: latest.priceGbp,
      source: 'admin_override',
      effectiveFrom: latest.effectiveFrom,
    };
  }
  return {
    lineId: line.id,
    kind: line.kind,
    priceGbp: line.priceGbp,
    source: 'rate_card',
    effectiveFrom: WEPREP_RATE_CARD_EFFECTIVE_FROM,
    fluctuates: line.fluctuates,
  };
}
/** One estimated charge line. A POA line has `estimated: false` and no total. */
export interface WeprepEstimateLine {
  lineId: string;
  service: string;
  unit: string;
  quantity: number;
  /** The resolved rate at the estimate date (never a guess). */
  rate: WeprepRateAtDate;
  /** quantity × rate for priced lines; `null` for POA (cannot be estimated). */
  lineTotalGbp: number | null;
  /** False = POA — this line's cost is ON APPLICATION and has no estimate. */
  estimated: boolean;
  /** The basis sentence rendered with the estimate. */
  basis: string;
}

export interface WeprepEstimate {
  /** The date the estimate is resolved at. */
  asOf: string;
  lines: WeprepEstimateLine[];
  /** Sum of the ESTIMATABLE lines only (never includes a POA guess). */
  estimatedTotalGbp: number | null;
  /** True only when every line could be estimated (no POA lines present). */
  complete: boolean;
  /** The stated basis — estimates are never confirmed charges. */
  basis: string;
}

/**
 * Build an ESTIMATE from card/override rates at a date. POA lines are honestly
 * returned with `estimated: false` and a `null` total — never approximated.
 * An undeclared line id is REFUSED.
 */
export function estimateWeprepCharges(
  lines: ReadonlyArray<{ lineId: string; quantity: number }>,
  date: string,
  overrides: readonly WeprepRateOverride[] = []
): WeprepEstimate {
  const estimateLines: WeprepEstimateLine[] = lines.map(({ lineId, quantity }) => {
    const line = getWeprepRateLine(lineId);
    const rate = weprepRateForDate(lineId, date, overrides);
    if (rate.kind === 'poa' || rate.priceGbp === null) {
      return {
        lineId: line.id,
        service: line.service,
        unit: line.unit,
        quantity,
        rate,
        lineTotalGbp: null,
        estimated: false,
        basis: 'Price on application — no estimate is shown for this line until WePrep quotes it.',
      };
    }
    return {
      lineId: line.id,
      service: line.service,
      unit: line.unit,
      quantity,
      rate,
      lineTotalGbp: rate.priceGbp * quantity,
      estimated: true,
      basis:
        rate.source === 'admin_override'
          ? `Admin-maintained price effective ${rate.effectiveFrom} — estimate only, not a confirmed charge.`
          : `WePrep rate card (${WEPREP_RATE_CARD.source.period}) — estimate only, not a confirmed charge.`,
    };
  });
  const estimatedLines = estimateLines.filter((l) => l.estimated);
  const total = estimatedLines.reduce((sum, l) => sum + (l.lineTotalGbp ?? 0), 0);
  return {
    asOf: date,
    lines: estimateLines,
    estimatedTotalGbp: estimatedLines.length === estimateLines.length ? total : total || null,
    complete: estimateLines.length > 0 && estimatedLines.length === estimateLines.length,
    basis: 'Estimated from the WePrep rate card and any admin-maintained overrides; NEVER a confirmed charge.',
  };
}

/** A recorded ACTUAL WePrep charge line (from data-entry/upload, not invented). */
export interface WeprepActualCharge {
  lineId: string;
  quantity: number;
  /** The actual amount in GBP as billed/recorded. */
  amountGbp: number;
}

export type WeprepVarianceStatus = 'matched' | 'over' | 'under' | 'estimate_only' | 'actual_only';

export interface WeprepReconciliationLine {
  lineId: string;
  service: string;
  estimatedTotalGbp: number | null;
  actualAmountGbp: number | null;
  varianceGbp: number | null;
  status: WeprepVarianceStatus;
}

export interface WeprepReconciliation {
  lines: WeprepReconciliationLine[];
  estimatedTotalGbp: number | null;
  actualTotalGbp: number;
  varianceGbp: number | null;
  /** Never auto-confirmed: `true` only when every line is matched. */
  reconciled: boolean;
  basis: string;
}

/**
 * Estimated-vs-actual reconciliation. Every line in EITHER side is reported:
 * a charge recorded with no estimate (`actual_only`) and an estimate with no
 * charge (`estimate_only`) are both surfaced — nothing is silently dropped.
 * The reconciliation is `reconciled` only when every estimated line has a
 * matching actual and no actual line has no estimate; the variance is real.
 */
export function reconcileWeprepCharges(
  estimate: WeprepEstimate,
  actuals: readonly WeprepActualCharge[]
): WeprepReconciliation {
  const actualByLine = new Map(actuals.map((a) => [a.lineId, a]));
  const lines: WeprepReconciliationLine[] = estimate.lines.map((estLine) => {
    const actual = actualByLine.get(estLine.lineId);
    if (!actual) {
      return {
        lineId: estLine.lineId,
        service: estLine.service,
        estimatedTotalGbp: estLine.lineTotalGbp,
        actualAmountGbp: null,
        varianceGbp: null,
        status: 'estimate_only',
      };
    }
    if (estLine.lineTotalGbp === null) {
      return {
        lineId: estLine.lineId,
        service: estLine.service,
        estimatedTotalGbp: null,
        actualAmountGbp: round2(actual.amountGbp),
        varianceGbp: null,
        status: 'actual_only',
      };
    }
    const variance = round2(actual.amountGbp - estLine.lineTotalGbp);
    return {
      lineId: estLine.lineId,
      service: estLine.service,
      estimatedTotalGbp: round2(estLine.lineTotalGbp),
      actualAmountGbp: round2(actual.amountGbp),
      varianceGbp: variance,
      status: variance === 0 ? 'matched' : variance > 0 ? 'over' : 'under',
    };
  });
  for (const actual of actuals) {
    if (!estimate.lines.some((l) => l.lineId === actual.lineId)) {
      const line = getWeprepRateLine(actual.lineId);
      lines.push({
        lineId: actual.lineId,
        service: line.service,
        estimatedTotalGbp: null,
        actualAmountGbp: round2(actual.amountGbp),
        varianceGbp: null,
        status: 'actual_only',
      });
    }
  }
  const actualTotal = round2(actuals.reduce((s, a) => s + a.amountGbp, 0));
  const unknownActuals = actuals.filter((a) => !estimate.lines.some((l) => l.lineId === a.lineId));
  const reconciled =
    unknownActuals.length === 0 &&
    lines.length === estimate.lines.length &&
    lines.every((l) => l.status === 'matched');
  return {
    lines,
    estimatedTotalGbp: estimate.estimatedTotalGbp,
    actualTotalGbp: actualTotal,
    varianceGbp: reconciled && estimate.estimatedTotalGbp !== null ? round2(actualTotal - estimate.estimatedTotalGbp) : null,
    reconciled,
    basis:
      'Reconciliation of estimated vs actual WePrep charges. It is NEVER automatic confirmation: a line is reconciled only when its estimate and its actual match.',
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}