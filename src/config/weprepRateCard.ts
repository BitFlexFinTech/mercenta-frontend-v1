/**
 * §W-4 (WePrep programme, 2026-12-01 owner directive) — THE WEPREP RATE CARD,
 * TRANSCRIBED FROM THE SUPPLIED SLA.
 *
 * WHY THIS FILE EXISTS
 * ---------------------
 * The gap analysis (`docs/WEPREP_GAP_ANALYSIS_2026-12-01.md` → §4) recorded the
 * ACTUAL WePrep rate card / commercial agreement as NOT in the repository — an
 * outstanding INPUT from Mercenta, with the rule that **no rate is ever
 * invented**. On 2026-12-01 Mercenta supplied the signed SLA:
 *
 *    We Prep E-commerce Logistics & Fulfilment Ltd — Service Level Agreement
 *    (SLA) for Vendor Preparation & D2C Fulfilment, with Mercenta Partners Ltd;
 *    §8 "Agreed Pricing — Mercenta Partners 2026 3PL Rate Card".
 *
 * A copy of the document lives at
 * `docs/company-documents/Mercenta Partners Ltd SLA.pdf`. THIS module is the
 * ONE owner of every figure transcribed from it, so a surface can never invent
 * a number: prices, minimum spend and the commercial notes all come from here,
 * rendered with the document citation. Where the card says "From £…" the figure
 * is a STARTING price; where it says "POA" the price is ON APPLICATION — this
 * module records that honestly and no surface may show a POA line as a
 * confirmed number.
 *
 * FAIL CLOSED — an unknown rate-line id is REFUSED, never silently defaulted;
 * a POA line has no price; a "From" line is never presented as a fixed price.
 */

/** The rate-card categories, exactly as the SLA groups them. */
export type WeprepRateCategory =
  | 'container_rates'
  | 'vendor_prep'
  | 'd2c_fulfilment'
  | 'd2c_returns'
  | 'works'
  | 'transport_courier'
  | 'storage'
  | 'monthly';

/** How a price is stated on the card: fixed, starting-from, or on application. */
export type WeprepRateKind = 'fixed' | 'from' | 'poa';

export const WEPREP_RATE_CATEGORY_LABELS: Record<WeprepRateCategory, string> = {
  container_rates: 'Container Rates',
  vendor_prep: 'Vendor Prep',
  d2c_fulfilment: 'D2C E-commerce Fulfilment',
  d2c_returns: 'D2C Customer Returns Management',
  works: 'Works',
  transport_courier: 'Transport & Courier',
  storage: 'Storage',
  monthly: 'Monthly',
};

export interface WeprepRateLine {
  /** Stable id — the ONE identity an admin override and an estimate reference. */
  id: string;
  category: WeprepRateCategory;
  /** The service label, exactly as the card names it. */
  service: string;
  /** The unit the price applies to (e.g. "Per container", "Per unit"). */
  unit: string;
  kind: WeprepRateKind;
  /**
   * The price in GBP (ex VAT, as the card states). `null` ONLY for POA lines —
   * a POA line has NO number and NO estimate may be shown for it.
   */
  priceGbp: number | null;
  /** Any qualifier printed on the card (limits, dimensions, exclusions). */
  note?: string;
  /** The card's "*Subject to fluctuations" marker, when present. */
  fluctuates?: boolean;
}

/**
 * THE canonical rate card — every figure transcribed verbatim from the supplied
 * SLA's "Mercenta Partners 2026 3PL Rate Card". Nothing here is invented.
 */
export const WEPREP_RATE_CARD = {
  /** The source document every figure is cited to. */
  source: {
    document:
      'Service Level Agreement (SLA) for Vendor Preparation & D2C Fulfilment — We Prep E-commerce Logistics & Fulfilment Ltd, with Mercenta Partners Ltd',
    section: '§8 — Agreed Pricing: "Mercenta Partners 2026 3PL Rate Card"',
    copy: 'docs/company-documents/Mercenta Partners Ltd SLA.pdf',
    period: '2026',
    exVat: true,
  },
  /** The card's printed minimum-spend note. */
  minimumMonthlySpendGbp: 1000,
  notes: [
    'Subject to a minimum spend of £1,000 per calendar month.',
    'Non-palletised cargo will be palletised and charged pallet receiving and a pallet and wrap fee on inbound.',
    'If the haulier requests pallet exchange upon delivery, a pallet & wrap fee applies per exchanged pallet.',
    'Pallets booked with 3rd-party hauliers (not booked by WePrep) are charged a £10 per pallet admin fee.',
    'Failed/delayed collections on 3rd-party-booked pallets are charged £10 per pallet per day until collected.',
    'Mixed palletised inbound consignments may be subject to devan rates based on volume and works required.',
    'Pallet storage requirements: 1000x1200x1500 Grade B+, max 500kg; non-compliant pallets are repalletised and charged the pallet & wrap fee.',
    '* Subject to fluctuations.',
    'All prices are ex VAT.',
    'Services are conducted under UKWA (United Kingdom Warehousing Association) Conditions of Warehousing and in line with HMRC’s FHDDS (Fulfilment House Due Diligence Scheme).',
  ],
  lines: [
    // ── Container Rates ──
    { id: 'shunt-from-fxt', category: 'container_rates', service: 'Shunt from FXT (excluding FSC)', unit: 'Per container', kind: 'fixed', priceGbp: 290, fluctuates: true },
    { id: 'devan-20ft', category: 'container_rates', service: 'Devan 20ft', unit: 'Per container', kind: 'fixed', priceGbp: 375, note: 'Max 1500 cartons, 10 splits' },
    { id: 'devan-40ft', category: 'container_rates', service: 'Devan 40ft', unit: 'Per container', kind: 'fixed', priceGbp: 415, note: 'Max 1500 cartons, 10 splits' },
    { id: 'additional-splits', category: 'container_rates', service: 'Additional splits', unit: 'Per split', kind: 'fixed', priceGbp: 9 },
    { id: 'additional-150-cartons', category: 'container_rates', service: 'Additional 150 cartons', unit: 'Per additional 150 cartons or part of', kind: 'fixed', priceGbp: 25 },
    { id: 'devan-20ft-palletised', category: 'container_rates', service: 'Devan 20ft palletised', unit: 'Per container', kind: 'fixed', priceGbp: 300 },
    { id: 'devan-40ft-palletised', category: 'container_rates', service: 'Devan 40ft palletised', unit: 'Per container', kind: 'fixed', priceGbp: 380 },
    // ── Vendor Prep ──
    { id: 'vendor-labelling', category: 'vendor_prep', service: 'Any labelling', unit: 'Per unit', kind: 'fixed', priceGbp: 0.62 },
    { id: 'vendor-unit-handling', category: 'vendor_prep', service: 'Unit handling (no prep required)', unit: 'Per unit', kind: 'fixed', priceGbp: 0.35 },
    { id: 'vendor-pollybagging', category: 'vendor_prep', service: 'Pollybagging', unit: 'Per unit', kind: 'fixed', priceGbp: 0.15, note: 'In addition to the unit handling fee' },
    { id: 'vendor-new-cartons', category: 'vendor_prep', service: 'New cartons (if required)', unit: 'Per carton', kind: 'fixed', priceGbp: 3.5 },
    // ── D2C E-commerce Fulfilment ──
    { id: 'd2c-order-fulfilment', category: 'd2c_fulfilment', service: 'Order fulfilment', unit: 'Per order', kind: 'fixed', priceGbp: 2.5, note: 'Including first pick & standard packaging' },
    { id: 'd2c-additional-picks', category: 'd2c_fulfilment', service: 'Additional picks', unit: 'Per pick', kind: 'fixed', priceGbp: 0.56 },
    { id: 'd2c-inserts', category: 'd2c_fulfilment', service: 'Inserts', unit: 'Per insert', kind: 'fixed', priceGbp: 0.23 },
    { id: 'd2c-rm-t48-letterbox', category: 'd2c_fulfilment', service: 'RM T48 Letterbox', unit: 'Per parcel', kind: 'fixed', priceGbp: 2.96, note: '35x25x2.5cm · 750g · GB' },
    { id: 'd2c-rm-t48-small-parcel', category: 'd2c_fulfilment', service: 'RM T48 Small Parcel', unit: 'Per parcel', kind: 'fixed', priceGbp: 3.71, note: '45x35x16cm · 2kg · GB' },
    { id: 'd2c-rm-t24-letterbox', category: 'd2c_fulfilment', service: 'RM T24 Letterbox', unit: 'Per parcel', kind: 'fixed', priceGbp: 3.55, note: '35x25x2.5cm · 750g · GB' },
    { id: 'd2c-rm-t24-small-parcel', category: 'd2c_fulfilment', service: 'RM T24 Small Parcel', unit: 'Per parcel', kind: 'fixed', priceGbp: 4.55, note: '45x35x16cm · 2kg · GB' },
    { id: 'd2c-dpd-next-day', category: 'd2c_fulfilment', service: 'DPD Next Day', unit: 'Per parcel', kind: 'fixed', priceGbp: 8.61, note: '100x60x60cm · 30kg · Mainland' },
    { id: 'd2c-dpd-next-day-multi', category: 'd2c_fulfilment', service: 'DPD Next Day (multi-parcel shipment)', unit: 'Per parcel', kind: 'fixed', priceGbp: 5.82, note: '100x60x60cm · 30kg · Mainland' },
    // ── D2C Customer Returns Management ──
    { id: 'd2c-returns-management', category: 'd2c_returns', service: 'Customer returns management', unit: 'First order item only', kind: 'fixed', priceGbp: 2.5, note: 'Including receiving, inspection and booking back into stock' },
    { id: 'd2c-returns-additional-units', category: 'd2c_returns', service: 'Additional units', unit: 'Per unit', kind: 'fixed', priceGbp: 0.56 },
    // ── Works ──
    { id: 'works-carton-forwarding', category: 'works', service: 'Carton forwarding (handling)', unit: 'Per carton', kind: 'fixed', priceGbp: 2.1 },
    { id: 'works-pallet-forwarding', category: 'works', service: 'Pallet forwarding', unit: 'Per pallet', kind: 'fixed', priceGbp: 17.3, note: 'Pick pallet only — no carton-level rework' },
    { id: 'works-labelling', category: 'works', service: 'Any labelling', unit: 'Per unit', kind: 'fixed', priceGbp: 0.62 },
    { id: 'works-pollybagging', category: 'works', service: 'Item pollybagging', unit: 'Per unit', kind: 'fixed', priceGbp: 0.15 },
    { id: 'works-unit-handling', category: 'works', service: 'Unit handling', unit: 'Per unit', kind: 'fixed', priceGbp: 0.35 },
    { id: 'works-amazon-removal', category: 'works', service: 'Amazon removal processing', unit: 'Per unit', kind: 'fixed', priceGbp: 0.93 },
    { id: 'works-item-disposal', category: 'works', service: 'Item disposal', unit: 'Per unit', kind: 'poa', priceGbp: null },
    { id: 'works-new-cartons', category: 'works', service: 'New cartons', unit: 'Per carton', kind: 'fixed', priceGbp: 3.5 },
    { id: 'works-pallet-build', category: 'works', service: 'Pallet build / reworking', unit: 'Per pallet', kind: 'fixed', priceGbp: 10 },
    { id: 'works-pallet-and-wrap', category: 'works', service: 'Pallet & wrap', unit: 'Per pallet', kind: 'fixed', priceGbp: 16.4 },
    { id: 'works-wrap-only', category: 'works', service: 'Wrap only', unit: 'Per pallet', kind: 'fixed', priceGbp: 8 },
    { id: 'works-pallet-unload-load', category: 'works', service: 'Pallet unloading / loading', unit: 'Per pallet', kind: 'fixed', priceGbp: 7 },
    { id: 'works-shrink-wrap', category: 'works', service: 'Machine shrink wrapping (product)', unit: 'Per unit', kind: 'poa', priceGbp: null },
    { id: 'works-bundling-kitting', category: 'works', service: 'Machine bundling / kitting', unit: 'Per unit', kind: 'poa', priceGbp: null },
    { id: 'works-pallet-disposal', category: 'works', service: 'Pallet disposal', unit: 'Per pallet', kind: 'fixed', priceGbp: 10 },
    { id: 'works-custom-kitting-poa', category: 'works', service: 'Custom kitting / bundling / contract packing / repacking / other reworks', unit: 'Per quotation', kind: 'poa', priceGbp: null, note: 'Quotation on request' },
    // ── Transport & Courier ──
    { id: 'transport-dpd-next-day', category: 'transport_courier', service: 'DPD next-day delivery', unit: 'Up to 30kg/carton', kind: 'from', priceGbp: 5.82 },
    { id: 'transport-pallet-network', category: 'transport_courier', service: 'Pallet network delivery', unit: 'Per pallet', kind: 'from', priceGbp: 39 },
    { id: 'transport-full-truck-loads', category: 'transport_courier', service: 'Full truck loads', unit: 'Per load', kind: 'from', priceGbp: 156 },
    // ── Storage ──
    { id: 'storage-cbm-sku-week', category: 'storage', service: 'Storage', unit: 'Per CBM/SKU per week', kind: 'fixed', priceGbp: 3.5 },
    // ── Monthly ──
    { id: 'monthly-digital-service-fee', category: 'monthly', service: 'Digital service fee', unit: 'Per month', kind: 'fixed', priceGbp: 45 },
  ],
} as const;

export type WeprepRateLineId = (typeof WEPREP_RATE_CARD.lines)[number]['id'];

/** Look a rate line up; an undeclared id is REFUSED, never silently defaulted. */
export function getWeprepRateLine(id: string): WeprepRateLine {
  const line = WEPREP_RATE_CARD.lines.find((l) => l.id === id);
  if (!line) {
    throw new Error(`Undeclared WePrep rate line: "${id}". A rate is never invented at the call site.`);
  }
  return line;
}

/** Is the string a declared rate-line id (fail-closed predicate for callers)? */
export function isWeprepRateLineId(id: string | undefined | null): id is WeprepRateLineId {
  return !!id && WEPREP_RATE_CARD.lines.some((l) => l.id === id);
}

/** The label for a rate line; an unknown id reads a fail-closed neutral. */
export function weprepRateLineLabel(id: string | undefined | null): string {
  if (!id) return 'Rate line not recorded';
  try {
    return getWeprepRateLine(id).service;
  } catch {
    return 'Rate line not recorded';
  }
}