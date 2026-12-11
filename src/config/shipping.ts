/**
 * §Canonical business model §11/§12 — shipping carrier routing + commercial terms.
 *
 * THE SINGLE SOURCE OF TRUTH for:
 *   1. which Mercenta carrier account is used for which lane, and
 *   2. the shipping commercial model (negotiated discount, mark-up, fees, VAT).
 *
 * Business rule (non-negotiable, centralised HERE — never duplicated in a UI):
 *   International brands  → DHL        (Mercenta's DHL UK account)
 *   UK domestic brands    → Palletline (Mercenta's Palletline account)
 *
 * Mercenta is the account holder. A brand never selects an arbitrary carrier;
 * the lane decides the carrier. Admin may override a single shipment, but the
 * default is this rule.
 *
 * ⚠️ COMMERCIAL TERMS BELOW ARE PLACEHOLDERS pending commercial sign-off. They
 * exist so the shipping economics are modelled end-to-end and are configurable
 * in ONE place. Nothing customer-facing should treat them as agreed terms.
 */

import type { CarrierId, ShippingLane } from'@/types';
/** §BATCH 2l (`AV-015`) — the ASN-before-receipt vocabulary's ONE owner lives in `@/types`. */
import { ASN_BEFORE_RECEIPT_STATES, type AsnBeforeReceiptState } from'@/types';
/** The UK marketplace id's ONE canonical home (§P12 reads it, never retypes it). */
import { UK_MARKETPLACE_ID } from'@/lib/spapi/transform';
/**
 * §P0 (2026-12-10) — REPOINTED: carrier STATE and the shipping COMMERCIAL
 * NUMBERS each have their own ONE owner now, so this module READS them instead
 * of holding a second copy. `carrierPolicy.ts` and `shippingCommercial.ts`
 * import no `@/` alias, so the plain-node Express server can read the SAME
 * numbers — which is how `server/dhlApiProxy.ts` stops hardcoding its own 12.5%
 * and its own 0.2 VAT rate.
 */
import { ACTIVE_CARRIER_IDS } from './carrierPolicy';
export {
  SHIPPING_COMMISSION_PCT,
  SHIPPING_COMMISSION_FRACTION,
  SHIPPING_COMMERCIAL_TERMS,
  SHIPPING_INCOTERM,
  UNITS_PER_CARTON,
  cartonsForUnits,
  DEFAULT_CARTON_DIMENSIONS_CM,
  type ShippingCommercialTerms,
} from './shippingCommercial';

/** Canonical Mercenta carrier accounts — the carriers Mercenta may SELECT (§P0). */
export const MERCENTA_CARRIER_ACCOUNTS: readonly CarrierId[] = ACTIVE_CARRIER_IDS;

/** The partnered-carrier pseudo-id used when Amazon arranges freight (collect). */
export const AMAZON_PARTNERED_CARRIER ='amazon_partner';

/** Lane → carrier account. The whole routing rule, declared exactly once. */
export const SHIPPING_CARRIER_ROUTING: Record<ShippingLane, CarrierId> = {
  international:'dhl',
  uk_domestic:'palletline',
};

/** Human-readable lane labels (one declaration). */
export const SHIPPING_LANE_LABELS: Record<ShippingLane, string> = {
  international:'International (DHL)',
  uk_domestic:'UK domestic (Palletline)',
};

/**
 * Mercenta carrier-account labels — one declaration, reused by every UI.
 *
 * §P0 (2026-12-10) — REPOINTED: `fedex` is a carrier identity again (wired and
 * DISABLED until its credential exists — fenced by `src/config/carrierPolicy.ts`,
 * the ONE owner of carrier state). `bak` never appears here. A label makes an id
 * presentable; whether it is SELECTABLE is the policy answer, never a label.
 */
export const MERCENTA_CARRIER_LABELS: Record<CarrierId, string> = {
  dhl:'DHL Express (Mercenta account)',
  fedex:'FedEx (Mercenta account — pending activation)',
  palletline:'Palletline (Mercenta account — dormant)',
  amazon_freight:'Amazon Freight (Mercenta account — pending API access and account verification)',
};

/**
 * RETIRED CARRIER IDS (recorded once, for REFUSAL).
 *
 * §P0 (2026-12-10) — REPOINTED: `fedex` was REMOVED from this register, because
 * the 2026-12-10 owner instruction made it a carrier identity again. It is now
 * merely DISABLED until a key exists — the carrier policy concern, not a
 * retirement. `bak` remains retired: never a `CarrierId`, never labelled, never
 * capability-declared, never reachable from any UI. The business model still
 * requires that a carrier which is NOT a Mercenta account is REFUSED and that
 * the refusal names the reason, so the retired id stays declared here in the
 * same single source of truth. A retired id confers nothing.
 */
export const RETIRED_CARRIER_IDS: readonly string[] = ['bak'] as const;

/** Is this a carrier id Mercenta has RETIRED (never an account, never usable)? */
export function isRetiredCarrier(carrier: string | null | undefined): boolean {
  return !!carrier && RETIRED_CARRIER_IDS.includes(carrier);
}

/**
 * Nation/region inputs that count as UK-domestic.
 * Europe is NOT domestic — only the United Kingdom itself.
 */
export const UK_DOMESTIC_NATION_ALIASES: readonly string[] = [
  'united kingdom',
  'uk',
  'gb',
  'great britain',
  'england',
  'scotland',
  'wales',
  'northern ireland',
] as const;

/**
 * §P0 (2026-12-10) — THE SHIPPING COMMERCIAL MODEL MOVED TO ITS OWN OWNER.
 *
 * `SHIPPING_COMMERCIAL_TERMS` — the freight mark-up, the negotiated discount,
 * the fees and the VAT rate — now lives in `src/config/shippingCommercial.ts`
 * and is RE-EXPORTED at the top of this file, so every existing reader of
 * `@/config/shipping` keeps working while there is exactly ONE declaration.
 * The mark-up is derived from the single `SHIPPING_COMMISSION_PCT` (D2: 15%).
 */

/**
 * §WAVE 3 — DECLARED LANE CAPABILITY PER MERCENTA CARRIER ACCOUNT.
 *
 * Eligibility is a DERIVATION (see `src/lib/shipping/carrierEligibility.ts`):
 * declared capability × provider state × lane × freight term. Declaring the
 * capability HERE, once, is what stops eligibility collapsing back into a
 * hardcoded if/else inside a component.
 *
 * The values are NOT invented: they restate the canonical business model and the
 * existing account labels in this file — international → DHL (parcel/general),
 * UK domestic → Palletline (palletised freight). Nothing else is claimed, and a
 * consignment whose declared service is not covered is refused rather than
 * silently booked on an account that does not declare it.
 */
export const MERCENTA_CARRIER_LANE_CAPABILITY: Record<
  CarrierId,
  { lanes: readonly ShippingLane[]; services: readonly ('parcel' |'palletised')[]; label: string }
> = {
  dhl: {
    lanes: ['international'],
    services: ['parcel'],
    label:'International parcel / general freight (Mercenta DHL UK account)',
  },
  /* §P0 (2026-12-10) — `fedex` is DECLARED again (D1: capability tables).
     Declaring a capability is NOT the same as being selectable: only carriers
     whose `carrierPolicy` state is `active` are ever offered, and FedEx is
     `pending` (greyed out) until its credential exists. */
  fedex: {
    lanes: ['international'],
    services: ['parcel'],
    label:'International parcel / general freight (Mercenta FedEx account — pending activation)',
  },
  palletline: {
    lanes: ['uk_domestic'],
    services: ['palletised'],
    label:'UK domestic palletised freight (Mercenta Palletline account — dormant)',
  },
  /* §AMAZON FREIGHT (2026-12-12) — DECLARED, NOT SELECTABLE. Amazon Freight is a UK ROAD-FREIGHT
     carrier (FTL and LTL), so its lane is `uk_domestic` and its service is `palletised`. Declaring a
     capability is NOT the same as being selectable: only a carrier whose `carrierPolicy` state is
     `active` is ever offered, and Amazon Freight is `pending` — greyed out until Amazon confirms
     API/EDI access and the credential is entered in Super Admin. The LTL-inbound-to-Amazon-FC-only
     rule lives in `src/config/amazonFreight.ts`, its ONE owner. */
  amazon_freight: {
    lanes: ['uk_domestic'],
    services: ['palletised'],
    label:'UK domestic road freight, FTL and LTL (Mercenta Amazon Freight account — pending access)',
  },
};


/**
 * §P12 — CHANNEL-GENERATED SHIPMENT LABELS: THE REGION RULE (declared once).
 *
 * The retail channel's `GetShipmentLabels` operation — *"Generate shipping labels
 * from Amazon"* — is offered in **one region only: NA** (programme
 * `docs/DASHBOARD_LOGISTICS_CLEANUP_PROGRAMME_2026-09-22.md` §3, and its
 * "never claim downloadable Amazon labels for UK/EU" rule). Mercenta operates the
 * UK/EU marketplaces, so the operation is NOT available to it, and the platform
 * must never claim a channel-generated label for a UK/EU consignment.
 *
 * Mercenta's OWN labels (the DHL / Palletline templates it issues as the account
 * holder) are unaffected — this rule governs the CHANNEL's label service only.
 *
 * It lives HERE, not in a component and not in a client, because it is a RULE
 * about the channel: both SP-API clients read this one declaration, so a client
 * cannot "succeed" at an operation the channel does not offer in this region.
 */
export type MarketplaceRegion ='NA' |'EU' |'FE';

/** The ONLY region the channel's label generation covers. */
export const CHANNEL_SHIPMENT_LABEL_REGIONS: readonly MarketplaceRegion[] = ['NA'] as const;

/**
 * The channel's NA marketplace identifiers — declared explicitly so availability
 * is decided by a known id list rather than by "not obviously Europe", and an
 * UNKNOWN marketplace fails closed instead of defaulting to available.
 */
export const CHANNEL_NA_MARKETPLACE_IDS: readonly string[] = [
  /** amazon.com */
  'ATVPDKIKX0DER',
  /** amazon.ca */
  'A2EUQ1WTGCTBG2',
  /** amazon.com.mx */
  'A1AM78C64UM0Y8',
] as const;

/**
 * Marketplace id → region. The ONE mapping. `UK_MARKETPLACE_ID` is imported from
 * its existing canonical home rather than retyped, so the UK id cannot drift.
 */
export const MARKETPLACE_REGION_BY_ID: Record<string, MarketplaceRegion> = {
  [UK_MARKETPLACE_ID]:'EU',
  ...Object.fromEntries(CHANNEL_NA_MARKETPLACE_IDS.map((id) => [id,'NA' as MarketplaceRegion])),
};

/** The rule, stated once with its source, for surfaces and validators. */
export const CHANNEL_SHIPMENT_LABEL_RULE = {
  label:'Channel-generated shipping labels',
  source:
    'GetShipmentLabels — the retail channel’s own label-generation operation. Regions: NA (only). Programme research table §3.',
  statement:
    'The retail channel generates shipment labels in NA only, so Mercenta never issues a channel-generated label for a UK/EU consignment. Mercenta issues its own carrier labels (DHL / Palletline) as the account holder.',
} as const;

/**
 * The region a marketplace belongs to — `'unknown'` when it is not declared,
 * which is REFUSED by `channelShipmentLabelsAvailability` rather than assumed.
 */
export function marketplaceRegion(
  marketplaceId: string | null | undefined
): MarketplaceRegion |'unknown' {
  if (!marketplaceId) return'unknown';
  return MARKETPLACE_REGION_BY_ID[marketplaceId] ??'unknown';
}

export interface ChannelShipmentLabelsAvailability {
  available: boolean;
  region: MarketplaceRegion |'unknown';
  /** A stated reason either way — never a silent no-op. */
  reason: string;
}

/**
 * Whether the CHANNEL will generate shipment labels for this marketplace.
 *
 * FAIL CLOSED: only a positively-declared NA marketplace is available. A UK/EU
 * marketplace — and any marketplace this platform does not know — is refused,
 * naming the rule. This is a rule-driven refusal, not a provider error, so a
 * caller can present it truthfully.
 */
export function channelShipmentLabelsAvailability(
  marketplaceId: string | null | undefined
): ChannelShipmentLabelsAvailability {
  const region = marketplaceRegion(marketplaceId);
  if (region !=='unknown' && CHANNEL_SHIPMENT_LABEL_REGIONS.includes(region)) {
    return {
      available: true,
      region,
      reason:`${CHANNEL_SHIPMENT_LABEL_RULE.label} are generated by the channel in ${region} — the operation is offered in this region. ${CHANNEL_SHIPMENT_LABEL_RULE.source}`,
    };
  }
  return {
    available: false,
    region,
    reason:`${region ==='unknown' ?'MARKETPLACE_REGION_UNKNOWN' :'LABELS_NOT_GENERATED_IN_REGION'} — ${CHANNEL_SHIPMENT_LABEL_RULE.statement} ${CHANNEL_SHIPMENT_LABEL_RULE.source}`,
  };
}

/**
 * AMAZON-DOCUMENTED (`AV-015`) — the ASN-BEFORE-RECEIPT rule, quoted from the channel's
 * own documentation (source `S9` of the Phase 0A audit).
 *
 * The rule was recorded in the platform's evidence but ENFORCED NOWHERE and SURFACED
 * NOWHERE: a consignment could be received at the channel with no confirmation on file
 * and nothing said so. The ONE owner (`src/lib/shipping/asnBeforeReceipt.ts`) now derives
 * the verdict and its operator-facing statement from this declaration, so the documented
 * chargeback trigger is visible rather than silent.
 */
export const ASN_BEFORE_RECEIPT_RULE_TEXT =
  'The retail channel requires the shipment confirmation (the ASN) to reach it BEFORE the goods are received at' +
  'its fulfilment centre. Missing or delayed shipment confirmations result in chargebacks, so Mercenta reports' +
  'whether the confirmation was on file before the receipt was logged.';

/**
 * §BATCH 2l (`AV-015`) — the operator-readable label of every declared ASN-before-receipt
 * state. Declared once, so a surface never invents its own wording; the guard below fails
 * at module load if a state is ever added without a label.
 */
export const ASN_BEFORE_RECEIPT_STATE_LABELS: Record<AsnBeforeReceiptState, string> = {
  compliant:'the confirmation was on file before the receipt',
  pending:'not received yet — the ordering rule is not due',
  exposed:'received WITHOUT the confirmation on file first — chargeback risk',
  unknown:'not verifiable — the channel’s receiving state could not be read',
};

for (const state of ASN_BEFORE_RECEIPT_STATES) {
  if (!ASN_BEFORE_RECEIPT_STATE_LABELS[state]) {
    throw new Error(
      `[shipping] the ASN-before-receipt state"${state}" has no declared label. Every declared state must be`+
        `labelled once, here, so no surface invents its own wording.`
    );
  }
}

/**
 * §BATCH 2n (`AV-016`) — THE ASN PALLET PROFILE (the ONE declaration of how
 * cartons are stacked for the ASN).
 *
 * WHY THIS EXISTS
 * ---------------
 * The channel documents that the ASN it receives carries *“carton + pallet
 * structures”* (source `S9` of the Phase 0A audit; `AV-016`). The platform
 * modelled the CARTON structure — and its SSCC identifiers — from P6, but a
 * carton was never assigned to a PALLET, so the ASN carried no pallet structure
 * at all: `AsnDetail` held cartons plus a loose pallet COUNT used only for
 * freight costing (`ShippingEstimateInput.palletCount`), which is a different
 * concept and is deliberately NOT reused here.
 *
 * WHAT THIS IS — AND IS NOT
 * -------------------------
 * This is **Mercenta's OWN declared packing model** — how many cartons Mercenta
 * stacks on one pallet in this environment. It is **NOT a retail-channel rule**:
 * no channel source reached states a cartons-per-pallet figure, and presenting
 * Mercenta's own assumption as if the channel required it would be a false
 * claim. The carton→pallet grouping itself is DERIVED from this declaration by
 * ONE owner (`src/lib/shipping/asnPallets.ts`), so the pallet structure on the
 * ASN is deterministic and there can never be a second, drifting copy.
 *
 * ACTIVATION: when a brand's real pallet profile is recorded, it replaces this
 * value. The grouping owner accepts an explicit capacity, so wiring the real
 * profile through changes no caller shape and no file outside this one.
 */
export const ASN_PALLET_PROFILE = {
  /** Cartons Mercenta stacks on one pallet — Mercenta's declared model, not a channel rule. */
  cartonsPerPallet: 6,
  /** Whose model this is. Stated so no surface can attribute it to the retail channel. */
  owner:'Mercenta',
  /** The stated basis, rendered wherever the structure is shown. */
  basis:
    'Mercenta-declared ASN pallet profile for this environment — a packing assumption, not a retail-channel rule.',
  /** How the real packing replaces it. */
  activation:
    'Replaced by a brand’s declared pallet profile once it is recorded; the grouping owner accepts an explicit capacity, so nothing else changes.',
  /** The channel's OWN documented evidence this models. */
  channelEvidence:
    'The retail channel documents that the shipment confirmation (ASN) it receives carries carton and pallet structures (source S9, register AV-016).',
} as const;
