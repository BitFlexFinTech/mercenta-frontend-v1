/**
 * §P7 (2026-12-11) — LANDED COST, WITH POSTPONED VAT ACCOUNTING.
 *
 * WHAT A LANDED COST IS, and why every line carries its own basis and source.
 * A landed cost is what a consignment actually costs to bring in: the goods, the
 * freight to bring them, the import duty the tariff imposes, and the import VAT.
 * Before P7 the platform added a duty figure that came from nowhere (a flat 4.5%)
 * and a VAT figure with no posture behind it, so a "landed cost" was a number
 * that could not be defended. Now every line names the rule it rests on and the
 * body that publishes that rule, and a line whose figure cannot be computed says
 * so — it is never silently zero and never blank.
 *
 * POSTPONED VAT ACCOUNTING (PVA) — THE REAL RULE, QUOTED. Mercenta is the
 * Importer of Record under DDP (owner decision D3), so the import VAT position is
 * Mercenta's. Under PVA a UK VAT-registered importer does NOT pay import VAT at
 * the border: it declares and recovers it on the same VAT Return. The effect on a
 * landed cost is precise and important — the import VAT is a REAL COST LINE but
 * carries NO cash due at the border. Both facts are shown separately, because
 * collapsing them either overstates the cash needed or hides the VAT.
 *
 *   Source: HM Revenue & Customs, "Check when you can account for import VAT on
 *   your VAT Return" (published 27 July 2020, last updated 16 June 2025).
 *
 * THE PRODUCTION POSTURE IS NOT INVENTED (owner decision D3). The production VAT
 * treatment is `configuration_required` until the business decides, so this module
 * computes NO production tax figure. A caller that wants the demo's real
 * arithmetic passes the labelled DEMO ILLUSTRATION explicitly — the illustration
 * and the production posture can never be confused, because the input says which
 * one is in force and the output repeats it.
 */
import { computeVat, type VatTreatment } from '@/config/vat';
import { resolveDutyRate, dutyAmountGbp, type DutyResolution } from './dutyEngine';

/** The body that publishes the postponed-VAT rule. */
export const POSTPONED_VAT_PUBLISHER = 'HM Revenue & Customs (HMRC)';

/** The publication, named, with its dates — the citation a surface shows. */
export const POSTPONED_VAT_SOURCE_LABEL =
  `${POSTPONED_VAT_PUBLISHER}, "Check when you can account for import VAT on your VAT Return" ` +
  '(published 27 July 2020, last updated 16 June 2025), gov.uk/guidance/check-when-you-can-account-for-import-vat-on-your-vat-return';

/** The rule, VERBATIM from the publisher. */
export const POSTPONED_VAT_RULE_TEXT =
  'Accounting for import VAT on your VAT Return means you declare and recover import VAT on the same VAT ' +
  'Return, rather than paying it upfront when the goods are imported and recovering it later. It is also ' +
  'called postponed VAT accounting.';

/** The eligibility condition, VERBATIM from the publisher. */
export const POSTPONED_VAT_ELIGIBILITY_TEXT =
  'Your business must be registered for VAT in the UK to use postponed VAT accounting.';

/** How import VAT is settled. */
export const VAT_ACCOUNTING_METHODS = ['postponed', 'paid_at_border'] as const;
export type VatAccountingMethod = (typeof VAT_ACCOUNTING_METHODS)[number];

/** One line of a landed cost. `amountGbp` is null ONLY with a stated reason. */
export interface LandedCostLine {
  id: 'goods' | 'freight' | 'duty' | 'import_vat';
  label: string;
  /** The figure. Null means "not computed", and `notComputedReason` then says why. */
  amountGbp: number | null;
  /** Present whenever `amountGbp` is null. Never present as an empty string. */
  notComputedReason: string | null;
  /** The rule the figure rests on. Always present. */
  basis: string;
  /** The body that publishes that rule. Always present. */
  source: string;
  /**
   * The cash due AT THE BORDER for this line. Differs from `amountGbp` only for
   * import VAT under postponed accounting, where it is zero while the cost is not.
   */
  dueAtBorderGbp: number;
}

export interface LandedCostInput {
  /** The goods' value for customs purposes (GBP). */
  goodsValueGbp: number;
  /** The freight charge to bring the goods (GBP). */
  freightGbp: number;
  /** The goods' commodity code, however the caller holds it. */
  hsCode?: string | null;
  /** The country the goods originate in. */
  originCountryCode?: string | null;
  /** A preferential scheme the caller believes it can claim, if any. */
  preferenceClaimed?: string | null;
  /**
   * The VAT posture in force. `configuration_required` means no production tax
   * figure is computed — the honest state until the business decides (D3).
   */
  vatTreatment: VatTreatment;
  /** Required for a rated treatment; the caller states it (never a hidden default). */
  vatRatePct?: number;
  /** Whether import VAT is postponed or paid at the border. */
  vatAccounting: VatAccountingMethod;
}

export interface LandedCostResult {
  goodsValueGbp: number;
  freightGbp: number;
  /** Null when the goods are not classified to a single tariff rate. */
  dutyGbp: number | null;
  /** Null when no VAT treatment has been decided. */
  importVatGbp: number | null;
  vatAccounting: VatAccountingMethod;
  /** Import VAT payable at the border. Zero under postponed accounting. */
  importVatDueAtBorderGbp: number;
  /** Import VAT declared and recovered on the VAT Return. Zero when paid at the border. */
  importVatPostponedGbp: number;
  /** The full landed cost. Null when any component could not be computed. */
  totalLandedCostGbp: number | null;
  /** The sum of the figures that ARE known — always a number, always labelled. */
  knownSubtotalGbp: number;
  /** Always present: says what the total includes and what is missing. */
  totalBasis: string;
  lines: readonly LandedCostLine[];
  duty: DutyResolution;
  vatTreatment: VatTreatment;
  requiresReview: boolean;
  reviewReasons: readonly string[];
}

const GOODS_SOURCE = 'The purchase order’s own declared goods value (the record of the sale to Mercenta).';
const FREIGHT_SOURCE =
  'The Mercenta freight charge for this consignment, derived from src/config/shippingCommercial.ts (the ONE owner of the freight rate and carton rule).';

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Compute the landed cost of a consignment, line by line, each with its basis and
 * its source. Pure and synchronous — no network call, so it is safe in a browser
 * and in demo mode.
 */
export function computeLandedCost(input: LandedCostInput): LandedCostResult {
  const goodsValueGbp = round2(Math.max(0, Number(input.goodsValueGbp) || 0));
  const freightGbp = round2(Math.max(0, Number(input.freightGbp) || 0));

  const duty = resolveDutyRate({
    hsCode: input.hsCode,
    originCountryCode: input.originCountryCode,
    preferenceClaimed: input.preferenceClaimed,
  });

  const dutyGbp = dutyAmountGbp(goodsValueGbp, duty);

  /* IMPORT VAT IS CHARGED ON THE CUSTOMS VALUE, WHICH INCLUDES DUTY. When the
     duty is not known the VAT cannot be computed either, and saying so is the
     honest answer: a VAT figure built on an invented duty would be a second
     invention stacked on the first. */
  const customsValueGbp = dutyGbp === null ? null : round2(goodsValueGbp + freightGbp + dutyGbp);
  const vat = computeVat({
    netGbp: customsValueGbp ?? 0,
    treatment: input.vatTreatment,
    ratePct: input.vatRatePct,
  });

  const importVatGbp = customsValueGbp === null || !vat.configured ? null : vat.vatGbp;
  const importVatDueAtBorderGbp =
    importVatGbp === null ? 0 : input.vatAccounting === 'postponed' ? 0 : importVatGbp;
  const importVatPostponedGbp =
    importVatGbp === null ? 0 : input.vatAccounting === 'postponed' ? importVatGbp : 0;

  const reviewReasons: string[] = [];
  if (duty.requiresReview) reviewReasons.push(...duty.reviewReasons);

  const dutyNotComputed =
    duty.state === 'unclassified'
      ? `${duty.reason} ${duty.requiredAction}`
      : null;
  if (dutyNotComputed) reviewReasons.push(dutyNotComputed);

  const vatNotComputed = !vat.configured
    ? 'No VAT treatment has been decided for this supply, so no import VAT figure is computed. The production posture is `configuration_required` until the business decides (owner decision D3).'
    : customsValueGbp === null
      ? 'Import VAT is charged on the customs value, which includes the duty. Because the duty could not be computed, the import VAT cannot be computed either.'
      : null;
  if (vatNotComputed) reviewReasons.push(vatNotComputed);

  const vatBasis =
    input.vatAccounting === 'postponed'
      ? `${POSTPONED_VAT_RULE_TEXT} Import VAT is therefore a real cost line with NO cash due at the border, and it is declared and recovered on the same VAT Return.`
      : 'Import VAT is paid at the border and recovered later through the normal input-tax rules.';

  const lines: LandedCostLine[] = [
    {
      id: 'goods',
      label: 'Goods value (customs value of the goods)',
      amountGbp: goodsValueGbp,
      notComputedReason: null,
      basis: 'The declared value of the goods for customs purposes.',
      source: GOODS_SOURCE,
      dueAtBorderGbp: goodsValueGbp,
    },
    {
      id: 'freight',
      label: 'Freight to bring the goods',
      amountGbp: freightGbp,
      notComputedReason: null,
      basis: 'The Mercenta freight charge for this consignment.',
      source: FREIGHT_SOURCE,
      dueAtBorderGbp: freightGbp,
    },
    {
      id: 'duty',
      label: 'Import duty',
      amountGbp: dutyGbp,
      notComputedReason: dutyNotComputed,
      basis: duty.basis,
      source: duty.source,
      dueAtBorderGbp: dutyGbp ?? 0,
    },
    {
      id: 'import_vat',
      label: input.vatAccounting === 'postponed' ? 'Import VAT (postponed — no cash at the border)' : 'Import VAT (paid at the border)',
      amountGbp: importVatGbp,
      notComputedReason: vatNotComputed,
      basis: vat.configured
        ? `${vat.basis} ${vatBasis}`
        : vatNotComputed ?? vat.basis,
      source: input.vatAccounting === 'postponed' ? POSTPONED_VAT_SOURCE_LABEL : 'HMRC VAT rules for imports (standard UK VAT rate from src/config/vat.ts).',
      dueAtBorderGbp: importVatDueAtBorderGbp,
    },
  ];

  const knownSubtotalGbp = round2(
    goodsValueGbp + freightGbp + (dutyGbp ?? 0) + (importVatGbp ?? 0)
  );

  const missing: string[] = [];
  if (dutyGbp === null) missing.push('import duty');
  if (importVatGbp === null) missing.push('import VAT');

  const totalLandedCostGbp = missing.length === 0 ? knownSubtotalGbp : null;
  const totalBasis =
    missing.length === 0
      ? `Goods £${goodsValueGbp.toFixed(2)} + freight £${freightGbp.toFixed(2)} + duty £${(dutyGbp as number).toFixed(2)} + import VAT £${(importVatGbp as number).toFixed(2)} = £${knownSubtotalGbp.toFixed(2)}. Duty basis: ${duty.basis}`
      : `A complete landed cost cannot be stated: ${missing.join(' and ')} could not be computed. The subtotal shown (£${knownSubtotalGbp.toFixed(2)}) covers only the figures that are known and is NOT a landed cost.`;

  return {
    goodsValueGbp,
    freightGbp,
    dutyGbp,
    importVatGbp,
    vatAccounting: input.vatAccounting,
    importVatDueAtBorderGbp,
    importVatPostponedGbp,
    totalLandedCostGbp,
    knownSubtotalGbp,
    totalBasis,
    lines,
    duty,
    vatTreatment: input.vatTreatment,
    requiresReview: reviewReasons.length > 0,
    reviewReasons,
  };
}

