/**
 * §W-2 (WePrep programme, 2026-12-01 owner directive) — THE TWO FULFILMENT
 * ARRANGEMENTS, declared once.
 *
 * WHY THIS FILE EXISTS
 * ---------------------
 * The onboarding wizard previously presented only the internal track keys
 * ("Brand-direct supply" / "Financed"). The directive names TWO ARRANGEMENTS a
 * brand chooses from, framed in the channel's operational terms:
 *
 *   1. Mercenta-managed via WePrep  — Mercenta arranges fulfilment through the
 *      declared 3PL (WePrep); maps internally to the `financed` track.
 *   2. Brand-managed direct-to-Amazon — the brand ships confirmed purchase
 *      orders directly to the channel; maps internally to the `direct_fulfillment`
 *      track.
 *
 * The internal track vocabulary (`fulfillmentTrack.ts`) is Mercenta's own and
 * continues to drive the scoring engine, contracts and payouts UNCHANGED. This
 * module is the ONE owner of the ARRANGEMENT presentation: the label, the hint,
 * the cost disclosure and the acknowledgement wording a brand is shown. A
 * surface never invents its own arrangement terminology, and a figure is never
 * invented — the Mercenta-managed cost disclosure cites the REAL WePrep rate
 * card supplied by Mercenta (`src/config/weprepRateCard.ts`, transcribed from
 * `docs/company-documents/Mercenta Partners Ltd SLA.pdf`) and states that
 * estimates from it are not confirmed charges.
 *
 * FAIL CLOSED — an undeclared arrangement id is REFUSED, never silently mapped.
 */
import type { FulfillmentTrack } from '@/types';

/** The two declared arrangements. `unassigned` is never an arrangement. */
export type FulfillmentArrangementId =
  | 'mercenta_managed_via_weprep'
  | 'brand_managed_direct_to_amazon';

export interface FulfillmentArrangement {
  id: FulfillmentArrangementId;
  /** Directive terminology — shown in onboarding and wherever the choice is quoted. */
  label: string;
  /** One-line hint for the arrangement card. */
  hint: string;
  /** The internal track this arrangement maps to (drives scoring/contracts/payouts). */
  track: Exclude<FulfillmentTrack, 'unassigned'>;
  /** The cost disclosure a brand is shown. No rate is ever invented here. */
  costDisclosure: string;
  /** The acknowledgement wording the brand must confirm before proceeding. */
  acknowledgement: string;
}

export const FULFILLMENT_ARRANGEMENTS: readonly FulfillmentArrangement[] = [
  {
    id: 'mercenta_managed_via_weprep',
    label: 'Mercenta-managed — via WePrep',
    hint: 'Mercenta handles fulfilment through our UK logistics partner (WePrep); the brand supplies the goods and Mercenta manages the operations.',
    track: 'financed',
    costDisclosure:
      'Mercenta-managed fulfilment is delivered through WePrep (We Prep E-commerce Logistics and Fulfilment Ltd), Mercenta’s declared UK third-party logistics partner. WePrep service charges apply per the REAL WePrep rate card supplied by Mercenta (the Mercenta Partners 2026 3PL Rate Card in the WePrep SLA — ex VAT, subject to its minimum spend and notes). The full card is shown in the logistics workspace; every figure is sourced from that document and none is invented. Estimates built from the card are estimates, never confirmed charges.',
    acknowledgement:
      'I understand that Mercenta-managed fulfilment is provided through WePrep, that Mercenta manages the operations, that WePrep service charges apply per the supplied WePrep rate card (Mercenta Partners 2026 3PL Rate Card, ex VAT), and that estimates shown from it are not confirmed charges.',
  },
  {
    id: 'brand_managed_direct_to_amazon',
    // The label is OUTWARD-facing copy, so it uses the platform's compliant channel
    // vocabulary ("retail channel"), never the channel's name (M12 wording rule).
    label: 'Brand-managed — direct to the retail channel',
    hint: 'You ship confirmed purchase orders directly to the retail channel yourself; Mercenta manages the purchase-order relationship and remits your share of net proceeds.',
    track: 'direct_fulfillment',
    costDisclosure:
      'You are responsible for shipping confirmed purchase orders directly to the retail channel. Mercenta does not arrange WePrep fulfilment for this arrangement, so no WePrep service charge applies here. You remain responsible for your own shipping cost and the channel’s ship-window compliance.',
    acknowledgement:
      'I understand that in this arrangement I ship confirmed purchase orders directly to the retail channel, that no WePrep fulfilment charge applies, and that I remain responsible for ship-window compliance.',
  },
];

/** Look an arrangement up; an undeclared id is REFUSED, never silently defaulted. */
export function getFulfillmentArrangement(
  id: FulfillmentArrangementId | string | null | undefined
): FulfillmentArrangement | null {
  if (!id) return null;
  const found = FULFILLMENT_ARRANGEMENTS.find((a) => a.id === id);
  return found ?? null;
}

/** The arrangement a brand chose, resolved from its internal track (the canonical link). */
export function arrangementForTrack(
  track: FulfillmentTrack | string | null | undefined
): FulfillmentArrangement | null {
  if (track === 'unassigned' || !track) return null;
  return FULFILLMENT_ARRANGEMENTS.find((a) => a.track === track) ?? null;
}

/** Is the string a declared arrangement id (fail-closed predicate for callers)? */
export function isFulfillmentArrangementId(
  id: string | undefined | null
): id is FulfillmentArrangementId {
  return !!id && FULFILLMENT_ARRANGEMENTS.some((a) => a.id === id);
}

/** The label for an arrangement; an unknown/absent arrangement reads a fail-closed neutral. */
export function fulfillmentArrangementLabel(
  id: FulfillmentArrangementId | string | null | undefined
): string {
  const arrangement = getFulfillmentArrangement(id);
  return arrangement ? arrangement.label : 'Arrangement not recorded';
}