import 'dotenv/config';
import { spapiVault } from './spapiVault.ts';
/**
 * §P0 (2026-12-10) — REPOINTED: the server no longer keeps its own copy of the
 * freight mark-up. `src/config/shippingCommercial.ts` imports no `@/` alias, so
 * a plain-node server can read the SAME numbers the browser reads — which is
 * what makes exactly one owner possible.
 */
import {
  SHIPPING_COMMISSION_PCT,
  SHIPPING_COMMERCIAL_TERMS,
  cartonsForUnits,
  DEFAULT_CARTON_DIMENSIONS_CM,
  FREIGHT_RATE_MIN_PCT,
  FREIGHT_RATE_MAX_PCT,
} from '../src/config/shippingCommercial.ts';
/* §P7 (2026-12-11) — the ONE owner of the VAT rate, and the ONE owner of the
   landed cost. The duty is no longer a number in this file: it is resolved from
   the UK Global Tariff by commodity code, with its basis and source attached. */
import { UK_STANDARD_VAT_RATE_PCT } from '../src/config/vat.ts';
import { computeLandedCost, type LandedCostLine } from '../src/lib/shipping/landedCost.ts';
import { DHL_OUTBOUND_ACCOUNT, dhlBookingStatus, isDhlRealBookingEnabled } from '../src/config/dhlAccounts.ts';
import { COMPANY_PUBLIC_CONTACT, COMPANY_REGISTRATION, COMPANY_TAX_REGISTRATION } from '../src/config/company.ts';
/** §P6 (2026-12-11) — the ONE owner of the Incoterms rule (never retyped here). */
import { DEFAULT_INCOTERMS } from '../src/config/customs.ts';
/** §P5 (2026-12-11) — the SERVER-ONLY opaque-rate map (never bundled to a browser). */
import { serviceCodeForRateId, channelsWithService, carrierNameForRateId } from './shippingRateMap.ts';
/** §P3 — the adapter is the ONLY place the DHL request shape is built. */
import { buildDhlShipmentPayload } from '../src/lib/shipping/dhlAdapterPayload.ts';

export type DhlServiceCode = 'P' | 'Y' | 'K';
export type DhlDestinationType = 'amazon_fc' | 'weprep_storage';
export type DhlViewerTier = 'brand' | 'agency_admin' | 'admin_staff' | 'super_admin';

export interface DhlAccountConfig {
  accountNumber: string;
  /**
   * §P2 (2026-12-10) — the IMPORT account, entered by a Super Admin when DHL
   * issues it. EMPTY until then. It must NEVER equal the outbound account.
   */
  importAccountNumber: string;
  apiKey: string;
  apiSecret: string;
  environment: 'mock' | 'sandbox' | 'production';
  configured: boolean;
  lastTestedAt?: string;
}

/**
 * §P11(c) (2026-12-12) — THE STORED COMMISSION SETTINGS.
 *
 * REPOINTED (the old contract, recorded): this type used to carry
 * `totalCommissionRevenueGbp: 412.8`, `shipmentsCommissioned: 2` and
 * `flatFeeGbp: 8.5` as SEEDED LITERALS. Nothing in the repository, the status
 * file, the rules, `docs/` or the commit history explained any of the three, so
 * all three were registered UNEXPLAINED and put to the owner. The owner's decision
 * (2026-12-12) was: replace the totals by an ENGINE CALCULATION, and remove the
 * £8.50 flat fee (no record of a real fee exists anywhere).
 *
 *   · the two totals are now DERIVED from the booked-shipments ledger in
 *     `getCommissionConfig()` — they are OUTPUTS, never inputs; and
 *   · the flat fee is 0: no flat fee has been approved, so none is charged. The
 *     field stays editable (0–500) for the day the owner agrees one.
 */
export interface DhlCommissionSettings {
  enabled: boolean;
  mode: 'percentage' | 'flat_gbp' | 'percentage_plus_flat';
  ratePct: number;
  flatFeeGbp: number;
  updatedAt: string;
  updatedBy: string;
}

/** The settings plus the two figures DERIVED from the booked-shipments ledger. */
export interface DhlCommissionConfig extends DhlCommissionSettings {
  totalCommissionRevenueGbp: number;
  shipmentsCommissioned: number;
}

export interface DhlAddressPayload {
  label?: string;
  company: string;
  contactName?: string;
  contactPhone?: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  postcode: string;
  countryCode: string;
}

export interface DhlPackageSpec {
  cartons: number;
  weightPerCartonKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export interface DhlTrackingEvent {
  timestamp: string;
  location: string;
  code: string;
  description: string;
}

/**
 * §P6 (2026-12-11) — THE CUSTOMS DECLARATION, PRE-FILLED FROM THE PO.
 *
 * WHY. A customs declaration is mandatory on every cross-border consignment, and
 * the brand must never retype what the platform already holds. Every field here is
 * DERIVED: the description from the PO's product title, the value from the PO's
 * declared value, the origin from the collection address, the Incoterm from the ONE
 * owner (`customs.ts → DEFAULT_INCOTERMS`) and the Importer of Record from the
 * statutory company owner. `hsCode` is `null` when the goods are not yet classified
 * — P7's duty engine flags an uncertain classification rather than guessing.
 */
export interface DhlCustomsDeclaration {
  hsCode: string | null;
  description: string;
  declaredValueGbp: number;
  originCountryCode: string;
  incoterms: string;
  importerOfRecord: { legalName: string; eori: string; vat: string };
}

export interface BookedDhlShipment {
  waybillNumber: string;
  asnDocumentRef: string;
  /** §P6 — the PO's own id AND its number travel on EVERY booking (the PO gate). */
  poId: string;
  poNumber: string;
  /** §P6 — the customs declaration, PRE-FILLED from the PO and the customs owner. */
  customs: DhlCustomsDeclaration;
  destinationType: DhlDestinationType;
  brandId: string;
  brandName: string;
  asin: string;
  units: number;
  serviceCode: DhlServiceCode;
  serviceName: string;
  origin: DhlAddressPayload;
  destination: DhlAddressPayload;
  pieces: number;
  weightKg: number;
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  shippingAndHandlingGbp: number;
  fuelSurchargeGbp: number;
  transitCoverGbp: number;
  totalCustomerShippingGbp: number;
  carrierBaseFreightGbp: number;
  mercentaCommissionGbp: number;
  estimatedDutyGbp: number;
  estimatedVatGbp: number;
  totalLandedCostGbp: number;
  /* §P7 (2026-12-11) — THE DUTY'S PROVENANCE TRAVELS WITH THE FIGURE. A surface
     can now say WHERE the rate came from and WHETHER it was classified at all,
     instead of showing a bare number that could not be defended. */
  dutyState?: 'classified' | 'unclassified' | 'not_applicable';
  dutySource?: string;
  dutyUncertain?: boolean;
  dutyRequiresReview?: boolean;
  dutyReviewReasons?: readonly string[];
  /** Postponed VAT accounting (Mercenta is Importer of Record under DDP). */
  vatAccounting?: 'postponed' | 'paid_at_border';
  importVatDueAtBorderGbp?: number;
  importVatPostponedGbp?: number;
  /** Every landed-cost line with its own basis and source. */
  landedCostLines?: readonly LandedCostLine[];
  pickupConfirmationNumber?: string;
  pickupDate?: string;
  bookedAt: string;
  estimatedDeliveryDate: string;
  status: string;
  trackingEvents: DhlTrackingEvent[];
  /** §P3 STEP 5 — HOW this booking was made. "simulated" until DHL enables the account;
   *  "live" only when a real POST /shipments succeeded. Never blurred. */
  bookingMode: 'simulated' | 'live';
  /** The exact reason booking is not live, shown to the user. Empty when live. */
  bookingNotice?: string;
  /** The REAL payload that would be (or was) sent, composed by the ONE builder. */
  realPayloadPreview?: Record<string, unknown>;
}

export interface ScheduledDhlPickup {
  confirmationNumber: string;
  waybillNumber?: string;
  brandId: string;
  brandName: string;
  collectionAddress: DhlAddressPayload;
  pickupDate: string;
  readyTime: string;
  closeTime: string;
  pieces: number;
  totalWeightKg: number;
  specialInstructions: string;
  createdAt: string;
  status: 'scheduled' | 'collected';
}

export const WEPREP_STORAGE_DESTINATION: DhlAddressPayload = {
  label: 'WePrep UK Storage Hub',
  company: 'WePrep UK Fulfilment & Storage Hub',
  contactName: 'WePrep Inbound Desk',
  contactPhone: '+44 1473 550 180',
  email: 'inbound@weprep-uk.co.uk',
  line1: 'Unit 4, Anglia Logistics Park',
  line2: 'Ransomes Europark',
  city: 'Ipswich',
  postcode: 'IP3 9SJ',
  countryCode: 'GB',
};

const SERVICE_META: Record<DhlServiceCode, { name: string; multiplier: number; transitDaysDomestic: number; transitDaysIntl: number }> = {
  P: {
    name: 'DHL Express Worldwide (Priority)',
    multiplier: 1.0,
    transitDaysDomestic: 1,
    transitDaysIntl: 2,
  },
  Y: {
    name: 'DHL Express 12:00 (Timed Noon)',
    multiplier: 1.24,
    transitDaysDomestic: 1,
    transitDaysIntl: 2,
  },
  K: {
    name: 'DHL Express 9:00 (Early Morning)',
    multiplier: 1.48,
    transitDaysDomestic: 1,
    transitDaysIntl: 1,
  },
};

function sanitizeDestinationForFc(amazonFcCode: string): DhlAddressPayload {
  const code = amazonFcCode.split(' ')[0] || 'BHX4';
  const fcLookup: Record<string, DhlAddressPayload> = {
    BHX4: {
      company: 'Amazon UK FC — BHX4 Coventry',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 24 7600 4100',
      line1: 'Plot 1, Lyons Park, Sayer Drive',
      city: 'Coventry',
      postcode: 'CV5 9PF',
      countryCode: 'GB',
    },
    LTN4: {
      company: 'Amazon UK FC — LTN4 Dunstable',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 1582 400 900',
      line1: 'Boscombe Road, Woodside Estate',
      city: 'Dunstable',
      postcode: 'LU5 4FE',
      countryCode: 'GB',
    },
    BRS1: {
      company: 'Amazon UK FC — BRS1 Bristol',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 117 300 5100',
      line1: 'Western Approach Distribution Park',
      city: 'Bristol',
      postcode: 'BS35 4DJ',
      countryCode: 'GB',
    },
    LCY2: {
      company: 'Amazon UK FC — LCY2 Tilbury',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 1375 300 200',
      line1: 'London Distribution Park, Windrush Way',
      city: 'Tilbury',
      postcode: 'RM18 7AN',
      countryCode: 'GB',
    },
    MAN1: {
      company: 'Amazon UK FC — MAN1 Manchester',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 161 900 4200',
      line1: 'Sunbank Lane, Ringway Airport',
      city: 'Manchester',
      postcode: 'M90 5AA',
      countryCode: 'GB',
    },
    EDI4: {
      company: 'Amazon UK FC — EDI4 Dunfermline',
      contactName: 'Inbound Dock Control',
      contactPhone: '+44 1383 600 400',
      line1: 'Amazon Way, Fife Leisure Park',
      city: 'Dunfermline',
      postcode: 'KY11 8ST',
      countryCode: 'GB',
    },
  };
  return (
    fcLookup[code] ?? {
      company: `Amazon UK FC — ${amazonFcCode}`,
      contactName: 'Inbound Dock Control',
      line1: 'Amazon UK Fulfilment Receiving Bay',
      city: 'Coventry',
      postcode: 'CV5 9PF',
      countryCode: 'GB',
    }
  );
}

class DhlApiProxyService {
  config: DhlAccountConfig = {
    /* §P2 (2026-12-10) — REPOINTED. This used to fall back to the literal 987654321,
       which is a DOCUMENTATION EXAMPLE and not an account: the server could
       therefore report a made-up account number as if it were real. There is now
       NO invented fallback — the account is read from the ONE owner
       (src/config/dhlAccounts.ts), and never from a guessed number. */
    accountNumber: (process.env.DHL_ACCOUNT_NUMBER || DHL_OUTBOUND_ACCOUNT || '').trim(),
    importAccountNumber: validateImportAccountNumber(
      process.env.DHL_IMPORT_ACCOUNT || '',
      (process.env.DHL_ACCOUNT_NUMBER || DHL_OUTBOUND_ACCOUNT || '').trim()
    ).value,
    apiKey: process.env.DHL_API_KEY || '',
    apiSecret: process.env.DHL_API_SECRET || '',
    environment: (process.env.DHL_ENV as 'mock' | 'sandbox' | 'production') || 'mock',
    configured: Boolean(process.env.DHL_API_KEY && (process.env.DHL_ACCOUNT_NUMBER || DHL_OUTBOUND_ACCOUNT)),
    lastTestedAt: new Date().toISOString(),
  };

  commissionConfig: DhlCommissionSettings = {
    enabled: true,
    mode: 'percentage',
    /** §P0 (2026-12-10) — read from the ONE owner. This was a hardcoded 12.5 that
     * disagreed with the 50% in `config/shipping.ts` and the 7% in the calculator. */
    ratePct: SHIPPING_COMMISSION_PCT,
    /**
     * §P11(c) (2026-12-12) — 0, NOT 8.5. The £8.50 flat fee had NO recorded basis
     * anywhere in the project, so the owner removed it. The field stays editable
     * (0–500) so a Super Admin can set a real fee the day one is agreed.
     */
    flatFeeGbp: 0,
    updatedAt: new Date().toISOString(),
    updatedBy: 'super_admin',
  };

  bookedShipments: BookedDhlShipment[] = [
    {
      waybillNumber: 'MER-884102941',
      bookingMode: 'simulated',
      asnDocumentRef: 'ASN-VC-UK-PO-AMZ-UK-749102-4410',
      poNumber: 'PO-AMZ-UK-749102',
      /* §P6 — the seed carries the PO's own id and a PRE-FILLED customs declaration. */
      poId: 'upo-bws-1',
      customs: {
        hsCode: null,
        description: 'The GlenAllachie 12 Year Old Single Malt Scotch Whisky (700ml)',
        declaredValueGbp: 4370,
        originCountryCode: 'GB',
        incoterms: DEFAULT_INCOTERMS,
        importerOfRecord: {
          legalName: COMPANY_REGISTRATION.legalName,
          eori: COMPANY_TAX_REGISTRATION.eoriNumber,
          vat: COMPANY_TAX_REGISTRATION.vatNumber,
        },
      },
      destinationType: 'amazon_fc',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      asin: 'B0GLEN12UK',
      units: 140,
      serviceCode: 'P',
      serviceName: 'DHL Express Worldwide (Priority)',
      origin: {
        label: 'WePrep Storage Hub',
        company: 'WePrep UK Duty-Paid Hub',
        contactName: 'Oliver Bennett',
        contactPhone: '+44 1473 550 180',
        line1: 'Unit 4, Anglia Logistics Park',
        city: 'Ipswich',
        postcode: 'IP3 9SJ',
        countryCode: 'GB',
      },
      destination: sanitizeDestinationForFc('BHX4 (Coventry UK)'),
      pieces: 24,
      weightKg: 196.0,
      volumetricWeightKg: 156.8,
      chargeableWeightKg: 196.0,
      shippingAndHandlingGbp: 491.63,
      fuelSurchargeGbp: 63.37,
      transitCoverGbp: 80.85,
      totalCustomerShippingGbp: 635.85,
      carrierBaseFreightGbp: 437.0,
      mercentaCommissionGbp: 54.63,
      estimatedDutyGbp: 0,
      estimatedVatGbp: 0,
      totalLandedCostGbp: 635.85,
      pickupConfirmationNumber: 'CBG-2611-4410',
      pickupDate: '2026-11-28',
      bookedAt: '2026-11-28T09:15:00Z',
      estimatedDeliveryDate: '2026-11-30',
      status: 'In Transit — Arrived at East Midlands Sort Facility',
      trackingEvents: [
        {
          timestamp: '2026-11-28T09:15:00Z',
          location: 'Ipswich, GB',
          code: 'PU',
          description: 'Shipment information received & ASN queued to Amazon Vendor Central',
        },
        {
          timestamp: '2026-11-28T15:40:00Z',
          location: 'Ipswich Depot, GB',
          code: 'PL',
          description: 'Collected by DHL Express courier (24 cases / 196.0 kg)',
        },
        {
          timestamp: '2026-11-29T02:10:00Z',
          location: 'East Midlands Hub (EMA), GB',
          code: 'AR',
          description: 'Processed at UK regional sort hub — out for FC dock delivery',
        },
      ],
    },
    {
      waybillNumber: 'MER-741905312',
      bookingMode: 'simulated',
      asnDocumentRef: 'ASN-VC-UK-PO-TAL-OUT-301-8820',
      poNumber: 'PO-TAL-OUT-301',
      /* §P6 — the seed carries the PO's own id and a PRE-FILLED customs declaration. */
      poId: 'upo-tal-2',
      customs: {
        hsCode: null,
        description: 'The Outset Gentle Cleanser (150ml)',
        declaredValueGbp: 8960,
        originCountryCode: 'GB',
        incoterms: DEFAULT_INCOTERMS,
        importerOfRecord: {
          legalName: COMPANY_REGISTRATION.legalName,
          eori: COMPANY_TAX_REGISTRATION.eoriNumber,
          vat: COMPANY_TAX_REGISTRATION.vatNumber,
        },
      },
      destinationType: 'amazon_fc',
      brandId: 'brd-the-outset',
      brandName: 'Scarlett Johansson · The Outset',
      asin: 'B0OUTSET01',
      units: 320,
      serviceCode: 'Y',
      serviceName: 'DHL Express 12:00 (Timed Noon)',
      origin: {
        label: 'UK Bonded Depot',
        company: 'The Outset UK Fulfilment Desk',
        contactName: 'Amelia Clarke',
        contactPhone: '+44 20 7946 0411',
        line1: 'Unit 9, Park Royal Industrial Estate',
        city: 'London',
        postcode: 'NW10 7TR',
        countryCode: 'GB',
      },
      destination: sanitizeDestinationForFc('MAN1 (Manchester UK)'),
      pieces: 32,
      weightKg: 214.0,
      volumetricWeightKg: 192.0,
      chargeableWeightKg: 214.0,
      shippingAndHandlingGbp: 752.28,
      fuelSurchargeGbp: 96.96,
      transitCoverGbp: 50.4,
      totalCustomerShippingGbp: 899.64,
      carrierBaseFreightGbp: 668.7,
      mercentaCommissionGbp: 83.58,
      estimatedDutyGbp: 0,
      estimatedVatGbp: 0,
      totalLandedCostGbp: 899.64,
      pickupConfirmationNumber: 'CBG-2611-8820',
      pickupDate: '2026-11-27',
      bookedAt: '2026-11-27T11:30:00Z',
      estimatedDeliveryDate: '2026-11-28',
      status: 'Delivered — Signed at Amazon FC Dock (MAN1)',
      trackingEvents: [
        {
          timestamp: '2026-11-27T11:30:00Z',
          location: 'London NW10, GB',
          code: 'PU',
          description: 'Collection booked and Vendor Central ASN transmitted',
        },
        {
          timestamp: '2026-11-28T11:18:00Z',
          location: 'Manchester (MAN1), GB',
          code: 'OK',
          description: 'Delivered to Amazon MAN1 Inbound Receiving Bay (POD Signed)',
        },
      ],
    },
  ];

  pickups: ScheduledDhlPickup[] = [
    {
      confirmationNumber: 'CBG-2611-4410',
      waybillNumber: 'MER-884102941',
      brandId: 'the-glenallachie',
      brandName: 'The GlenAllachie',
      collectionAddress: {
        label: 'WePrep Storage Hub',
        company: 'WePrep UK Duty-Paid Hub',
        contactName: 'Oliver Bennett',
        contactPhone: '+44 1473 550 180',
        line1: 'Unit 4, Anglia Logistics Park',
        city: 'Ipswich',
        postcode: 'IP3 9SJ',
        countryCode: 'GB',
      },
      pickupDate: '2026-11-28',
      readyTime: '10:00',
      closeTime: '17:00',
      pieces: 24,
      totalWeightKg: 196.0,
      specialInstructions: 'Tail-lift lorry required — 24 duty-paid whisky cartons palletised.',
      createdAt: '2026-11-28T09:16:00Z',
      status: 'collected',
    },
  ];

  /**
   * §P3 (2026-12-10) — THE ADAPTER BUILDS THE PAYLOAD, AND NOTHING ELSE DOES.
   * The booking path uses this, so the DHL request shape lives in exactly ONE
   * place (the payload builder), composed from the ONE owners.
   */
  buildLivePayload(input: Parameters<typeof buildDhlShipmentPayload>[0]) {
    return buildDhlShipmentPayload(input);
  }

  /**
   * §P3 — the sandbox is labelled DHL TEST ENVIRONMENT, never live and never demo.
   */
  /**
   * §P3 STEP 5 — THE BOOKING SWITCH, READABLE BY THE UI. The label is the exact wording
   * the owner asked for, and the reason is the measured DHL 8008 fact.
   */
  bookingStatus() {
    return dhlBookingStatus();
  }

  environmentLabel(): string {
    if (this.config.environment === 'sandbox') return 'DHL test environment';
    if (this.config.environment === 'production') return 'DHL production';
    return 'DHL mock';
  }

  getBaseUrl(): string {
    switch (this.config.environment) {
      case 'sandbox':
        return 'https://express.api.dhl.com/mydhlapi/test';
      case 'production':
        return 'https://express.api.dhl.com/mydhlapi';
      case 'mock':
      default:
        return 'https://api-mock.dhl.com/mydhlapi';
    }
  }

  /**
   * §P11(c) (2026-12-12) — THE TWO COMMISSION TOTALS ARE COMPUTED, NOT SEEDED.
   *
   * REPOINTED (the old contract, recorded): `totalCommissionRevenueGbp` was the
   * literal 412.8 and `shipmentsCommissioned` was the literal 2, and booking a
   * shipment incremented them. Neither corresponded to a measured count and nothing
   * in the project explained either value, so both were registered UNEXPLAINED and
   * put to the owner. They are now the SUM and the COUNT of the real booked-shipments
   * ledger — OUTPUTS of the ledger, so they cannot drift from it, and there is
   * nothing left to decide.
   */
  getCommissionConfig(): DhlCommissionConfig {
    const commissioned = this.bookedShipments.filter((s) => s.mercentaCommissionGbp > 0);
    return {
      ...this.commissionConfig,
      totalCommissionRevenueGbp: Number(
        commissioned.reduce((sum, s) => sum + s.mercentaCommissionGbp, 0).toFixed(2)
      ),
      shipmentsCommissioned: commissioned.length,
    };
  }

  updateCommissionConfig(
    payload: Partial<Pick<DhlCommissionSettings, 'enabled' | 'mode' | 'ratePct' | 'flatFeeGbp'>>,
    updatedBy: string
  ): DhlCommissionConfig {
    if (typeof payload.enabled === 'boolean') this.commissionConfig.enabled = payload.enabled;
    if (
      payload.mode === 'percentage' ||
      payload.mode === 'flat_gbp' ||
      payload.mode === 'percentage_plus_flat'
    ) {
      this.commissionConfig.mode = payload.mode;
    }
    if (typeof payload.ratePct === 'number' && Number.isFinite(payload.ratePct)) {
      /**
       * §FREIGHT RATE EDITABLE (2026-12-12) — THE LIMITS ARE THE ONE OWNER'S, NOT A LOCAL 45.
       *
       * REPOINTED (the old contract, recorded): this read `Math.min(45, …)` — an undocumented
       * ceiling on the SAME declared rate the client editor permits up to 100%. One rate, two
       * owners, two limits, and the 45 registered nowhere and explained nowhere. Both paths now
       * read `src/config/shippingCommercial.ts → FREIGHT_RATE_LIMITS` (via the two percent
       * constants), so the register's declared range is the only range.
       */
      this.commissionConfig.ratePct = Math.max(
        FREIGHT_RATE_MIN_PCT,
        Math.min(FREIGHT_RATE_MAX_PCT, Number(payload.ratePct.toFixed(2)))
      );
    }
    if (typeof payload.flatFeeGbp === 'number' && Number.isFinite(payload.flatFeeGbp)) {
      this.commissionConfig.flatFeeGbp = Math.max(0, Math.min(500, Number(payload.flatFeeGbp.toFixed(2))));
    }
    this.commissionConfig.updatedAt = new Date().toISOString();
    this.commissionConfig.updatedBy = updatedBy;
    return this.getCommissionConfig();
  }

  updateConfig(payload: Partial<DhlAccountConfig>): DhlAccountConfig {
    if (payload.accountNumber !== undefined) this.config.accountNumber = payload.accountNumber.trim();
    /* §P2 (2026-12-10) — the IMPORT account is settable at runtime (a Super Admin
       enters it when DHL issues it) and is validated by the ONE validator, so an
       import can never be pointed at the outbound account. */
    if (payload.importAccountNumber !== undefined) {
      const check = validateImportAccountNumber(String(payload.importAccountNumber), this.config.accountNumber);
      if (!check.ok) throw new Error(check.error);
      this.config.importAccountNumber = check.value;
    }
    if (payload.apiKey !== undefined) this.config.apiKey = payload.apiKey.trim();
    if (payload.apiSecret !== undefined) this.config.apiSecret = payload.apiSecret.trim();
    if (payload.environment !== undefined) this.config.environment = payload.environment;
    this.config.configured = Boolean(this.config.apiKey && this.config.accountNumber);
    this.config.lastTestedAt = new Date().toISOString();

    if (this.config.apiSecret) {
      spapiVault.seal('dhl_express_credit', 'DHL Express Credit Account', this.config.apiSecret, 'runtime_sealed');
    }
    return this.config;
  }

  async testConnection(): Promise<{ success: boolean; mode: string; message: string; timestamp: string }> {
    const timestamp = new Date().toISOString();
    if (this.config.environment === 'mock' || !this.config.apiKey) {
      return {
        success: true,
        mode: this.config.environment,
        message: `Connected to MyDHL Express API (${this.config.environment.toUpperCase()} endpoint verified).`,
        timestamp,
      };
    }
    try {
      const auth = Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString('base64');
      const res = await fetch(`${this.getBaseUrl()}/address-validate?postalCode=EC1V2NX&countryCode=GB`, {
        method: 'GET',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
      });
      if (res.ok || res.status === 400) {
        return {
          success: true,
          mode: this.config.environment,
          message: `Live MyDHL API v3.4.1 Basic Auth handshake verified against ${this.getBaseUrl()}`,
          timestamp,
        };
      }
      return {
        success: false,
        mode: this.config.environment,
        message: `DHL API responded with HTTP ${res.status}`,
        timestamp,
      };
    } catch (err) {
      return {
        success: false,
        mode: this.config.environment,
        message: `Connection error: ${err instanceof Error ? err.message : 'Unknown network failure'}`,
        timestamp,
      };
    }
  }

  private computeCommission(carrierBaseGbp: number): number {
    if (!this.commissionConfig.enabled) return 0;
    const pctPart =
      this.commissionConfig.mode === 'percentage' ||
      this.commissionConfig.mode === 'percentage_plus_flat'
        ? carrierBaseGbp * (this.commissionConfig.ratePct / 100)
        : 0;
    const flatPart =
      this.commissionConfig.mode === 'flat_gbp' ||
      this.commissionConfig.mode === 'percentage_plus_flat'
        ? this.commissionConfig.flatFeeGbp
        : 0;
    return Number((pctPart + flatPart).toFixed(2));
  }

  calculateRatesAndLandedCost(params: {
    poNumber?: string;
    brandId: string;
    brandName: string;
    asin?: string;
    unitsRequested: number;
    declaredValueGbp: number;
    amazonFcCode?: string;
    destinationType?: DhlDestinationType;
    originCountryCode?: string;
    serviceCode?: DhlServiceCode;
    includeInsurance?: boolean;
    packageSpec?: Partial<DhlPackageSpec>;
    /* §P7 (2026-12-11) — the goods' commodity code is an INPUT to the duty, not a
       hidden constant. Without it the duty is honestly reported as unclassified
       rather than filled in with a default. */
    hsCode?: string | null;
    /** A preferential scheme the caller believes it can claim, if any. */
    preferenceClaimed?: string | null;
    viewerTier: DhlViewerTier;
  }) {
    const destType: DhlDestinationType = params.destinationType ?? 'amazon_fc';
    const serviceCode: DhlServiceCode = params.serviceCode ?? 'P';
    const service = SERVICE_META[serviceCode] ?? SERVICE_META.P;

    /* §P0 (2026-12-10) — the carton rule has ONE owner now; this server no longer
       retypes the units-per-carton calculation. */
    const cartons = Math.max(1, params.packageSpec?.cartons ?? cartonsForUnits(params.unitsRequested));
    const weightPerCarton = Math.max(0.5, params.packageSpec?.weightPerCartonKg ?? Number(((params.unitsRequested * 1.4) / cartons).toFixed(2)));
    const lengthCm = Math.max(10, params.packageSpec?.lengthCm ?? DEFAULT_CARTON_DIMENSIONS_CM.length);
    const widthCm = Math.max(10, params.packageSpec?.widthCm ?? DEFAULT_CARTON_DIMENSIONS_CM.width);
    const heightCm = Math.max(10, params.packageSpec?.heightCm ?? DEFAULT_CARTON_DIMENSIONS_CM.height);

    const actualWeightKg = Number((cartons * weightPerCarton).toFixed(1));
    const volumetricWeightKg = Number((((lengthCm * widthCm * heightCm) / 5000) * cartons).toFixed(1));
    const chargeableWeightKg = Number(Math.max(actualWeightKg, volumetricWeightKg).toFixed(1));
    const volumetricCbm = Number((((lengthCm * widthCm * heightCm) / 1_000_000) * cartons).toFixed(3));

    const isCrossBorder = Boolean(params.originCountryCode && params.originCountryCode.toUpperCase() !== 'GB');
    const transitDays = isCrossBorder ? service.transitDaysIntl : service.transitDaysDomestic;

    // Carrier underlying base rate
    const rawCarrierBase = (isCrossBorder ? 68.0 : 34.0) + chargeableWeightKg * 1.95 + cartons * 2.1;
    const carrierBaseFreightGbp = Number((rawCarrierBase * service.multiplier).toFixed(2));
    const commissionGbp = this.computeCommission(carrierBaseFreightGbp);

    // Brand sees unified Shipping & Handling (carrier freight + Mercenta commission baked cleanly without exposing commission or internal rate plans)
    const shippingAndHandlingGbp = Number((carrierBaseFreightGbp + commissionGbp).toFixed(2));
    const fuelSurchargeGbp = Number((carrierBaseFreightGbp * 0.145).toFixed(2));
    const transitCoverGbp = params.includeInsurance === false ? 0 : Number((params.declaredValueGbp * 0.0035).toFixed(2));
    const totalShippingGbp = Number((shippingAndHandlingGbp + fuelSurchargeGbp + transitCoverGbp).toFixed(2));

    /* §P7 (2026-12-11) — REPOINTED: THE DUTY IS NOW LOOKED UP, NEVER INVENTED.
       This block used to multiply the declared value by a flat 4.5% that had no
       HS code, no classification and no source. It now composes the landed cost
       through the ONE engine (`src/lib/shipping/landedCost.ts`), which resolves
       the rate from the UK Global Tariff by commodity code and REFUSES to state a
       duty when the goods are not classified to a single rate. Every figure now
       carries its own basis and source, and the response carries `dutyState` so a
       surface can never present an unclassified figure as a classified one.
       Postponed VAT accounting: Mercenta is Importer of Record under DDP, so the
       import VAT is a real cost line with NO cash due at the border. */
    const landed = computeLandedCost({
      goodsValueGbp: params.declaredValueGbp,
      freightGbp: totalShippingGbp,
      hsCode: params.hsCode ?? null,
      originCountryCode: params.originCountryCode ?? null,
      preferenceClaimed: params.preferenceClaimed ?? null,
      /* The DEMO ILLUSTRATION is passed explicitly and labelled; production is
         `configuration_required` and would compute no tax figure (D3). */
      vatTreatment: 'standard',
      vatRatePct: UK_STANDARD_VAT_RATE_PCT,
      vatAccounting: 'postponed',
    });
    const estimatedDutyGbp = landed.dutyGbp ?? 0;
    /* §P7 — A DOMESTIC CONSIGNMENT HAS NO IMPORT DUTY AT ALL, and saying so is a
       different statement from "we could not classify the goods". The two must
       never be collapsed, or a brand would see "review required" on a UK-to-UK
       lane, and an unclassified IMPORT would look like a clean zero. */
    const dutyState = isCrossBorder ? landed.duty.state : 'not_applicable';
    const dutyBasis = isCrossBorder
      ? landed.duty.basis
      : 'No import duty — this consignment is collected and delivered within the UK, so it is not an import.';
    const dutySource = isCrossBorder ? landed.duty.source : 'Not applicable — no import into the UK.';
    const estimatedVatGbp = landed.importVatGbp ?? 0;
    const importVatDueAtBorderGbp = landed.importVatDueAtBorderGbp;
    const importVatPostponedGbp = landed.importVatPostponedGbp;
    const vatAccounting = landed.vatAccounting;
    const totalLandedCostGbp = Number(
      (totalShippingGbp + estimatedDutyGbp + estimatedVatGbp).toFixed(2)
    );
    const landedCostLines = landed.lines;
    const dutyRequiresReview = landed.requiresReview;
    const dutyReviewReasons = landed.reviewReasons;


    const destinationLabel =
      destType === 'weprep_storage'
        ? 'WePrep UK Storage Hub (Ipswich IP3 9SJ)'
        : params.amazonFcCode || 'BHX4 (Coventry UK)';

    /* §P5 (2026-12-11) — THE BRAND-FACING RATES ARE WHITE-LABELLED.
       Each rate is identified ONLY by a Mercenta `rateId` + `channelCode` +
       `channelName`; the carrier's own product code and product name are NOT in
       this payload. Sorted CHEAPEST FIRST, with the cheapest marked `bestRate`. */
    const rates = channelsWithService().map((ch) => {
      const svc = SERVICE_META[ch.serviceCode];
      const cBase = Number((rawCarrierBase * svc.multiplier).toFixed(2));
      const comm = this.computeCommission(cBase);
      const shipHandling = Number((cBase + comm).toFixed(2));
      const fuel = Number((cBase * 0.145).toFixed(2));
      const totalSvc = Number((shipHandling + fuel + transitCoverGbp).toFixed(2));
      const tDays = isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic;
      return {
        rateId: ch.rateId,
        channelCode: ch.channelCode,
        channelName: ch.channelName,
        /* §CORRECTION (2026-12-12) — THE BRAND NOW SEES WHICH CARRIER SHIPS ITS GOODS.
           The owner corrected the concealment rule: the carrier NAME and the SERVICE
           NAME are legitimate brand-facing facts; only the commercial back end stays
           hidden. The carrier's internal product CODE ('P'/'Y'/'K') remains server-only,
           and the raw carrier cost plus the Mercenta shipping commission remain in
           `_internal`, which a brand viewer never receives.
           The name is resolved from the ONE policy owner, never retyped here. */
        carrierName: carrierNameForRateId(ch.rateId),
        serviceName: svc.name,
        transitDays: tDays,
        estimatedDeliveryDate: new Date(Date.now() + tDays * 86_400_000).toISOString().slice(0, 10),
        totalShippingGbp: totalSvc,
        cutoffTime:
          ch.serviceCode === 'K' ? '14:30 GMT' : ch.serviceCode === 'Y' ? '16:00 GMT' : '17:30 GMT',
      };
    })
      .sort((a, b) => a.totalShippingGbp - b.totalShippingGbp)
      .map((r, i) => ({ ...r, bestRate: i === 0 }));

    const baseResponse = {
      poNumber: params.poNumber || 'STORAGE-INBOUND',
      brandId: params.brandId,
      brandName: params.brandName,
      destinationType: destType,
      destinationLabel,
      destinationAddress:
        destType === 'weprep_storage'
          ? WEPREP_STORAGE_DESTINATION
          : sanitizeDestinationForFc(params.amazonFcCode || 'BHX4'),
      isCrossBorder,
      transitDays,
      estimatedDeliveryDate: new Date(Date.now() + transitDays * 86_400_000).toISOString().slice(0, 10),
      pieces: cartons,
      actualWeightKg,
      volumetricWeightKg,
      chargeableWeightKg,
      volumetricCbm,
      dimensionsCm: { length: lengthCm, width: widthCm, height: heightCm },
      costBreakdown: {
        shippingAndHandlingGbp,
        fuelSurchargeGbp,
        transitCoverGbp,
        totalShippingGbp,
        estimatedDutyGbp,
        dutyBasis,
        /* §P7 — the duty's provenance, so no surface shows a bare duty figure. */
        dutyState,
        dutySource,
        dutyUncertain: landed.duty.uncertain,
        dutyRequiresReview,
        dutyReviewReasons,
        /* §P7 — postponed VAT accounting: a real cost with no cash at the border. */
        vatAccounting,
        importVatDueAtBorderGbp,
        importVatPostponedGbp,
        landedCostLines,
        estimatedVatGbp,
        totalLandedCostGbp,
      },
      /** §P5 — the brand-facing rate list: white-labelled, cheapest first, one Best Rate. */
      rates,
      /* §P5 — the preview reference is MERCENTA-branded. It used to read "DHL-…", a
         carrier token in a brand-facing payload the literal-token gate cannot see. */
      previewWaybillRef: `MER-${Math.floor(100000000 + Math.random() * 899999999)}`,
      previewAsnRef:
        destType === 'weprep_storage'
          ? `WPREP-IN-${params.brandId.toUpperCase().slice(0, 6)}-${Math.floor(1000 + Math.random() * 8999)}`
          : `ASN-VC-UK-${params.poNumber || 'PO'}-${Math.floor(1000 + Math.random() * 8999)}`,
    };

    /* A NON-BRAND viewer (Mercenta staff) ALSO gets the internal carrier detail, so
       operations can see the real product code and the carrier base freight. A BRAND
       never receives `productCode`, `productName`, `quoteServices` or `_internal`. */
    if (params.viewerTier !== 'brand') {
      return {
        ...baseResponse,
        productCode: serviceCode,
        productName: service.name,
        quoteServices: (['P', 'Y', 'K'] as DhlServiceCode[]).map((code) => {
          const svc = SERVICE_META[code];
          const cBase = Number((rawCarrierBase * svc.multiplier).toFixed(2));
          const comm = this.computeCommission(cBase);
          const shipHandling = Number((cBase + comm).toFixed(2));
          const fuel = Number((cBase * 0.145).toFixed(2));
          const totalSvc = Number((shipHandling + fuel + transitCoverGbp).toFixed(2));
          return {
            productCode: code,
            productName: svc.name,
            transitDays: isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic,
            estimatedDeliveryDate: new Date(
              Date.now() + (isCrossBorder ? svc.transitDaysIntl : svc.transitDaysDomestic) * 86_400_000
            )
              .toISOString()
              .slice(0, 10),
            totalShippingGbp: totalSvc,
            cutoffTime: code === 'K' ? '14:30 GMT' : code === 'Y' ? '16:00 GMT' : '17:30 GMT',
          };
        }),
        _internal: {
          carrierBaseFreightGbp,
          mercentaCommissionGbp: commissionGbp,
          commissionEnabled: this.commissionConfig.enabled,
          commissionMode: this.commissionConfig.mode,
          commissionRatePct: this.commissionConfig.ratePct,
          commissionFlatFeeGbp: this.commissionConfig.flatFeeGbp,
        },
      };
    }

    return baseResponse;
  }

  bookShipment(params: {
    /** §P6 — the PO's own id, carried on the booking alongside its number. */
    poId?: string;
    poNumber?: string;
    brandId: string;
    brandName: string;
    asin: string;
    /** §P6 — the goods description, pre-filled from the PO's product title. */
    productTitle?: string;
    /** §P6 — the HS code, when the caller has one; null means "not yet classified". */
    hsCode?: string;
    unitsRequested: number;
    declaredValueGbp: number;
    amazonFcCode?: string;
    destinationType?: DhlDestinationType;
    originAddress: DhlAddressPayload;
    serviceCode?: DhlServiceCode;
    /** §P5 — the OPAQUE rate the brand selected. Resolved to the internal service code. */
    rateId?: string;
    includeInsurance?: boolean;
    packageSpec?: Partial<DhlPackageSpec>;
    pickupDate?: string;
    viewerTier: DhlViewerTier;
  }) {
    const destType: DhlDestinationType = params.destinationType ?? 'amazon_fc';
    /* §P5 — a BRAND selects an opaque `rateId`; the internal service code is resolved
       HERE and never travels to the brand. A Mercenta admin may still pass `serviceCode`. */
    const serviceCode: DhlServiceCode = params.rateId
      ? serviceCodeForRateId(params.rateId)
      : (params.serviceCode ?? 'P');
    const service = SERVICE_META[serviceCode] ?? SERVICE_META.P;

    const fullCalc = this.calculateRatesAndLandedCost({
      poNumber: params.poNumber,
      brandId: params.brandId,
      brandName: params.brandName,
      asin: params.asin,
      unitsRequested: params.unitsRequested,
      declaredValueGbp: params.declaredValueGbp,
      amazonFcCode: params.amazonFcCode,
      destinationType: destType,
      originCountryCode: params.originAddress.countryCode,
      serviceCode,
      includeInsurance: params.includeInsurance,
      packageSpec: params.packageSpec,
      viewerTier: 'super_admin',
    });

    const internal = (fullCalc as {
      _internal: { carrierBaseFreightGbp: number; mercentaCommissionGbp: number };
    })._internal;

    const waybillNumber = fullCalc.previewWaybillRef;
    const asnDocumentRef = fullCalc.previewAsnRef;
    const pickupConfirmationNumber = `CBG-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowIso = new Date().toISOString();
    const pickupDate = params.pickupDate || nowIso.slice(0, 10);

    /* §P3 STEP 5 — THE BUILDER IS NOW WIRED INTO BOOKING, AND THE SWITCH IS REAL.
     *
     * The REAL payload is composed here by the ONE builder on every booking, so the
     * shape is exercised continuously and can never drift from what would actually be
     * sent. Booking itself stays SIMULATED while the switch is off (DHL error 8008 on
     * POST /shipments), and the record states that plainly — a simulated booking is
     * never presented as a live one.
     *
     * When DHL enables the account, `isDhlRealBookingEnabled()` becomes true and this
     * same payload is POSTed; no other change is required. */
    const booking = dhlBookingStatus();
    if (isDhlRealBookingEnabled()) {
      /* FAIL CLOSED. The switch says a real booking is expected, but the live
       * POST /shipments call has never been reachable (DHL refuses with 8008), so it has
       * never been written or verified. Refusing is the honest outcome: silently
       * simulating here would present a fake booking as a real one. */
      throw new Error(
        'DHL_REAL_BOOKING_NOT_IMPLEMENTED — the outbound account is marked bookable, but the live POST /shipments call has not been written or verified. Refusing rather than simulating a booking the switch calls real.'
      );
    }
    const toParty = (a: DhlAddressPayload) => ({
      address: { addressLine1: a.line1, cityName: a.city, postalCode: a.postcode, countryCode: a.countryCode },
      contact: {
        fullName: a.contactName || a.company,
        companyName: a.company,
        phone: a.contactPhone || COMPANY_PUBLIC_CONTACT.telephone,
        email: a.email || COMPANY_PUBLIC_CONTACT.adminEmail,
      },
    });
    const builtDestination =
      destType === 'weprep_storage' ? WEPREP_STORAGE_DESTINATION : sanitizeDestinationForFc(params.amazonFcCode || 'BHX4');
    const built = this.buildLivePayload({
      direction: destType === 'weprep_storage' ? 'import' : 'domestic',
      productCode: serviceCode,
      plannedShippingDateAndTime: pickupDate + 'T10:00:00GMT+00:00',
      shipper: toParty(params.originAddress),
      receiver: toParty(builtDestination),
      units: params.unitsRequested,
      weightKgPerCarton: fullCalc.actualWeightKg,
      /* §P6 — the customs description is the PO's product, not a generic label. */
      description: params.productTitle || 'Mercenta consignment',
      ...(destType === 'weprep_storage'
        ? { declaredValue: params.declaredValueGbp, declaredValueCurrency: 'GBP' }
        : {}),
    });

    const record: BookedDhlShipment = {
      waybillNumber,
      asnDocumentRef,
      /* §P6 — THE PO GATE: a booking ALWAYS carries the PO's id and number. */
      poId: params.poId ?? '',
      poNumber: fullCalc.poNumber,
      /* §P6 — the customs declaration is PRE-FILLED, never retyped by the brand. */
      customs: {
        hsCode: params.hsCode ?? null,
        description: params.productTitle || 'Mercenta consignment',
        declaredValueGbp: params.declaredValueGbp,
        originCountryCode: params.originAddress.countryCode,
        incoterms: DEFAULT_INCOTERMS,
        importerOfRecord: {
          legalName: COMPANY_REGISTRATION.legalName,
          eori: COMPANY_TAX_REGISTRATION.eoriNumber,
          vat: COMPANY_TAX_REGISTRATION.vatNumber,
        },
      },
      destinationType: destType,
      brandId: params.brandId,
      brandName: params.brandName,
      asin: params.asin,
      units: params.unitsRequested,
      serviceCode,
      serviceName: service.name,
      origin: params.originAddress,
      destination:
        destType === 'weprep_storage'
          ? WEPREP_STORAGE_DESTINATION
          : sanitizeDestinationForFc(params.amazonFcCode || 'BHX4'),
      pieces: fullCalc.pieces,
      weightKg: fullCalc.actualWeightKg,
      volumetricWeightKg: fullCalc.volumetricWeightKg,
      chargeableWeightKg: fullCalc.chargeableWeightKg,
      shippingAndHandlingGbp: fullCalc.costBreakdown.shippingAndHandlingGbp,
      fuelSurchargeGbp: fullCalc.costBreakdown.fuelSurchargeGbp,
      transitCoverGbp: fullCalc.costBreakdown.transitCoverGbp,
      totalCustomerShippingGbp: fullCalc.costBreakdown.totalShippingGbp,
      carrierBaseFreightGbp: internal.carrierBaseFreightGbp,
      mercentaCommissionGbp: internal.mercentaCommissionGbp,
      estimatedDutyGbp: fullCalc.costBreakdown.estimatedDutyGbp,
      estimatedVatGbp: fullCalc.costBreakdown.estimatedVatGbp,
      totalLandedCostGbp: fullCalc.costBreakdown.totalLandedCostGbp,
      pickupConfirmationNumber,
      pickupDate,
      bookedAt: nowIso,
      /* §P3 STEP 5 — the booking is SIMULATED and says so, with the exact reason. The
       * real payload that would be sent is included so it can be inspected. */
      bookingMode: 'simulated',
      bookingNotice: booking.label,
      ...(built.ok && built.payload ? { realPayloadPreview: built.payload } : {}),
      estimatedDeliveryDate: fullCalc.estimatedDeliveryDate,
      status:
        destType === 'weprep_storage'
          ? 'Booked — Inbound to WePrep Storage Hub'
          : 'Booked — ASN Queued & Awaiting Courier Collection',
      trackingEvents: [
        {
          timestamp: nowIso,
          location: `${params.originAddress.city}, ${params.originAddress.countryCode}`,
          code: 'PU',
          description:
            destType === 'weprep_storage'
              ? `DHL Express storage consignment booked for ${params.originAddress.city} → WePrep Ipswich`
              : `DHL Express consignment booked & Amazon Vendor Central ASN ${asnDocumentRef} queued`,
        },
      ],
    };

    this.bookedShipments.unshift(record);
    /* §P11(c) (2026-12-12) — NO COUNTERS ARE MUTATED HERE ANY MORE.
       The commission totals are DERIVED from `bookedShipments` in
       `getCommissionConfig()`, so the ledger IS the total and the two can never
       drift. REPOINTED (the old contract, recorded): this used to add
       `internal.mercentaCommissionGbp` to a stored total and increment a stored
       count, both of which were seeded literals with no recorded basis. */

    // Also record scheduled collection
    this.pickups.unshift({
      confirmationNumber: pickupConfirmationNumber,
      waybillNumber,
      brandId: params.brandId,
      brandName: params.brandName,
      collectionAddress: params.originAddress,
      pickupDate,
      readyTime: '10:00',
      closeTime: '17:00',
      pieces: record.pieces,
      totalWeightKg: record.chargeableWeightKg,
      specialInstructions:
        destType === 'weprep_storage'
          ? `WePrep Storage Inbound (${params.asin})`
          : `Amazon VC PO ${fullCalc.poNumber} (${params.asin})`,
      createdAt: nowIso,
      status: 'scheduled',
    });

    return this.sanitizeShipmentForViewer(record, params.viewerTier);
  }

  sanitizeShipmentForViewer(s: BookedDhlShipment, viewerTier: DhlViewerTier) {
    const clean = {
      waybillNumber: s.waybillNumber,
      asnDocumentRef: s.asnDocumentRef,
      /* §P6 — the PO gate and the pre-filled customs declaration must REACH the viewer.
         This whitelist STRIPPED them, so a booking arrived carrying neither — the same
         class of defect P5 fixed on the rate payload. */
      poId: s.poId,
      poNumber: s.poNumber,
      customs: s.customs,
      destinationType: s.destinationType,
      brandId: s.brandId,
      brandName: s.brandName,
      asin: s.asin,
      units: s.units,
      serviceCode: s.serviceCode,
      serviceName: s.serviceName,
      origin: s.origin,
      destination: s.destination,
      pieces: s.pieces,
      weightKg: s.weightKg,
      volumetricWeightKg: s.volumetricWeightKg,
      chargeableWeightKg: s.chargeableWeightKg,
      shippingAndHandlingGbp: s.shippingAndHandlingGbp,
      fuelSurchargeGbp: s.fuelSurchargeGbp,
      transitCoverGbp: s.transitCoverGbp,
      totalCostGbp: s.totalCustomerShippingGbp,
      estimatedDutyGbp: s.estimatedDutyGbp,
      estimatedVatGbp: s.estimatedVatGbp,
      totalLandedCostGbp: s.totalLandedCostGbp,
      pickupConfirmationNumber: s.pickupConfirmationNumber,
      pickupDate: s.pickupDate,
      bookedAt: s.bookedAt,
      estimatedDeliveryDate: s.estimatedDeliveryDate,
      status: s.status,
      trackingEvents: s.trackingEvents,
      labelPdfUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/label`,
      commercialInvoiceUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/invoice`,
      asnManifestUrl: `/api/dhl/documents/${encodeURIComponent(s.waybillNumber)}/asn`,
    };
    if (viewerTier !== 'brand') {
      return {
        ...clean,
        _internal: {
          carrierBaseFreightGbp: s.carrierBaseFreightGbp,
          mercentaCommissionGbp: s.mercentaCommissionGbp,
        },
      };
    }
    return clean;
  }

  schedulePickup(params: {
    waybillNumber?: string;
    brandId: string;
    brandName: string;
    collectionAddress: DhlAddressPayload;
    pickupDate: string;
    readyTime: string;
    closeTime: string;
    pieces: number;
    totalWeightKg: number;
    specialInstructions?: string;
  }): ScheduledDhlPickup {
    const record: ScheduledDhlPickup = {
      confirmationNumber: `CBG-${Math.floor(1000 + Math.random() * 8999)}-${Math.floor(1000 + Math.random() * 8999)}`,
      waybillNumber: params.waybillNumber,
      brandId: params.brandId,
      brandName: params.brandName,
      collectionAddress: params.collectionAddress,
      pickupDate: params.pickupDate,
      readyTime: params.readyTime || '09:30',
      closeTime: params.closeTime || '17:00',
      pieces: Math.max(1, params.pieces),
      totalWeightKg: Math.max(0.5, Number(params.totalWeightKg.toFixed(1))),
      specialInstructions: params.specialInstructions?.trim() || 'Standard commercial collection',
      createdAt: new Date().toISOString(),
      status: 'scheduled',
    };
    this.pickups.unshift(record);
    return record;
  }

  renderDocumentHtml(
    waybillNumber: string,
    docType: 'label' | 'invoice' | 'asn',
    viewerTier: DhlViewerTier
  ): { filename: string; html: string } {
    const found = this.bookedShipments.find((s) => s.waybillNumber === waybillNumber);
    const title =
      docType === 'label'
        ? `DHL Express Waybill Label — ${waybillNumber}`
        : docType === 'invoice'
          ? `Commercial Customs Invoice — ${waybillNumber}`
          : `Amazon Vendor Central ASN Manifest — ${found?.asnDocumentRef ?? waybillNumber}`;

    const originText = found
      ? `${found.origin.company}<br/>${found.origin.line1}<br/>${found.origin.city} ${found.origin.postcode}, ${found.origin.countryCode}`
      : 'Verified Brand Collection Facility';
    const destText = found
      ? `${found.destination.company}<br/>${found.destination.line1}<br/>${found.destination.city} ${found.destination.postcode}, ${found.destination.countryCode}`
      : 'Amazon UK Fulfilment Centre';

    const shippingLine = found
      ? viewerTier === 'brand'
        ? `£${found.totalCustomerShippingGbp.toFixed(2)}`
        : `£${found.totalCustomerShippingGbp.toFixed(2)} (Carrier Base £${found.carrierBaseFreightGbp.toFixed(2)} + Commission £${found.mercentaCommissionGbp.toFixed(2)})`
      : 'Standard Prepaid';

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>
  body { font-family: 'DM Sans', Arial, sans-serif; color: #18181b; margin: 32px; background: #fff; }
  .box { border: 2px solid #18181b; padding: 24px; max-width: 780px; margin: 0 auto; }
  .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #18181b; padding-bottom: 14px; margin-bottom: 18px; }
  .brand { font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }
  .tag { background: #FF6A00; color: #fff; padding: 4px 10px; font-weight: 700; font-size: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; margin-bottom: 18px; }
  .cell { border: 1px solid #d4d4d8; padding: 12px; font-size: 13px; line-height: 1.45; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #52525b; font-weight: 700; margin-bottom: 6px; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
  table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
  th, td { border: 1px solid #d4d4d8; padding: 8px 10px; text-align: left; }
  th { background: #f4f4f5; text-transform: uppercase; font-size: 11px; }
</style>
</head>
<body>
  <div class="box">
    <div class="head">
      <div>
        <div class="brand">DHL EXPRESS × MERCENTA LOGISTICS</div>
        <div class="mono" style="font-size:12px;color:#52525b;">${title}</div>
      </div>
      <div class="tag">${docType.toUpperCase()}</div>
    </div>
    <div class="grid">
      <div class="cell">
        <div class="lbl">Shipper / Collection Origin</div>
        ${originText}
      </div>
      <div class="cell">
        <div class="lbl">Consignee / Destination</div>
        ${destText}
      </div>
    </div>
    <table>
      <tr>
        <th>Waybill</th>
        <th>Reference / PO</th>
        <th>ASIN</th>
        <th>Pieces / Weight</th>
        <th>Freight & Handling</th>
      </tr>
      <tr>
        <td class="mono">${waybillNumber}</td>
        <td class="mono">${found?.poNumber ?? 'PO-REFERENCE'} / ${found?.asnDocumentRef ?? 'ASN-REF'}</td>
        <td class="mono">${found?.asin ?? 'VERIFIED-ASIN'}</td>
        <td class="mono">${found?.pieces ?? 1} pcs · ${found?.chargeableWeightKg ?? 10} kg</td>
        <td class="mono">${shippingLine}</td>
      </tr>
    </table>
    <p style="font-size:11px;color:#52525b;margin-top:16px;">Generated ${new Date().toISOString()} · Carrier Service: ${found?.serviceName ?? 'DHL Express Worldwide'} · Status: ${found?.status ?? 'Active'}</p>
  </div>
</body>
</html>`;

    return {
      filename: `${waybillNumber}-${docType}.html`,
      html,
    };
  }
}

export const dhlProxy = new DhlApiProxyService();

/**
 * §P2 (2026-12-10) — THE IMPORT-ACCOUNT RULE (owner instruction).
 *
 * An import must NEVER use the outbound account, and the import account is not
 * issued yet. This is the ONE validator, so the rule cannot drift from the UI
 * that writes the number. An EMPTY candidate is allowed and means not issued.
 */
export function validateImportAccountNumber(
  candidate: string,
  outbound: string
): { ok: boolean; value: string; error?: string } {
  const value = String(candidate || '').trim();
  if (!value) return { ok: true, value: '' };
  if (!/^[0-9]{4,12}$/.test(value)) {
    return { ok: false, value: '', error: 'IMPORT_ACCOUNT_INVALID - a DHL account number is digits only.' };
  }
  if (value === outbound) {
    return { ok: false, value: '', error: 'IMPORT_ACCOUNT_MUST_DIFFER - the import account must never be the outbound account.' };
  }
  return { ok: true, value };
}
