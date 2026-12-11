/**
 * §P0 (2026-12-10) — THE ONE OWNER OF THE SHIPPING COMMERCIAL NUMBERS.
 *
 * WHY THIS MODULE EXISTS. The freight mark-up was declared FOUR times and they
 * disagreed: 50% in `src/config/shipping.ts`, 7% in
 * `src/lib/shipping/shippingCalculator.ts`, a third set (7% / 7% / 8%) seeded
 * in `src/data/demoStore.ts`, and 12.5% hardcoded in `server/dhlApiProxy.ts`.
 * A brand could therefore be charged one mark-up while the server quote and
 * the ledger assumed another.
 *
 * WHY IT IMPORTS NOTHING FROM THE `@/` ALIAS. The plain-node Express server
 * (`server/dhlApiProxy.ts`, run by `tsx server.ts`) cannot resolve the `@/`
 * alias, so a server-side copy of these numbers was unavoidable — until they
 * moved here. Both the browser code and the server now import THIS one module,
 * which is what makes exactly one owner possible.
 *
 * OWNER INSTRUCTION (2026-12-10) — D2: "default 15%, relabelled Freight Rate,
 * one owner for the number."
 */

import type { PolicyCarrierId } from "./carrierPolicy";
import { UK_STANDARD_VAT_RATE_PCT } from "./vat";

/**
 * THE MERCENTA FREIGHT MARK-UP (percentage) — relabelled "Freight Rate" on every
 * brand-facing surface. This is the ONE number; no second copy exists anywhere.
 */
/**
 * §P1 (2026-12-10) — THE OPTIONAL ENVIRONMENT OVERRIDE (owner instruction).
 *
 * The mark-up must be changeable by environment while staying ONE fact, so the
 * environment is an INPUT to this owner and never a second copy: nothing else
 * reads the variable, and the value resolved here is the only value any
 * calculation uses. The browser can only see VITE_-prefixed names; the plain
 * node server sees the unprefixed name. Both are read HERE and nowhere else.
 */
function readCommissionOverridePct(): number | null {
  const metaEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const procEnv = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env;
  const raw = String(
    metaEnv?.VITE_MERCENTA_SHIPPING_COMMISSION_PCT ?? procEnv?.MERCENTA_SHIPPING_COMMISSION_PCT ?? ""
  ).trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100 ? n : null;
}

/** The declared default. The SSOT gate pins the number HERE, and only here. */
export const SHIPPING_COMMISSION_PCT_DEFAULT = 15;

/** The resolved freight mark-up: the override when one is set, else the default. */
export const SHIPPING_COMMISSION_PCT = readCommissionOverridePct() ?? SHIPPING_COMMISSION_PCT_DEFAULT;

/** The same value as a fraction, so no caller ever divides it again. */
export const SHIPPING_COMMISSION_FRACTION = SHIPPING_COMMISSION_PCT / 100;

/**
 * §FREIGHT RATE EDITABLE — THE PERMITTED RANGE, DECLARED ONCE (2026-12-12).
 *
 * WHY HERE, AND WHY THIS IS A FIX. The Freight Rate is editable by a Super Admin, and the
 * range it may be set to was owned by `src/data/demoStore.ts` (a browser demo module) while
 * `server/dhlApiProxy.ts → updateCommissionConfig` clamped the SAME declared rate to a
 * DIFFERENT ceiling — `0–45` — which was registered nowhere and explained nowhere. So one
 * rate had two owners and two limits, and the undocumented 45 governed a Super Admin's
 * action. Both runtimes read THIS module (it imports nothing from `@/`), so the range now
 * has ONE owner and BOTH edit paths use it.
 *
 * The register declares the range as **0–100 percent, step 0.01**
 * (`numbers-register.json → shipping.freightRatePct → editable.validation`).
 */
export const FREIGHT_RATE_LIMITS = {
  /** The smallest permitted mark-up, as a FRACTION (0 = 0%). */
  minFraction: 0,
  /** The largest permitted mark-up, as a FRACTION (1 = 100%). */
  maxFraction: 1,
  /** The step an operator may enter, in PERCENT — the register's declared step. */
  stepPercent: 0.01,
} as const;

/** The same range in PERCENT, so no caller multiplies by 100 twice. */
export const FREIGHT_RATE_MIN_PCT = FREIGHT_RATE_LIMITS.minFraction * 100;
/** The largest permitted mark-up in PERCENT. */
export const FREIGHT_RATE_MAX_PCT = FREIGHT_RATE_LIMITS.maxFraction * 100;

/**
 * §D3 — THE PRODUCTION INCOTERM for a Mercenta-carried consignment. Mercenta
 * Partners Ltd is the Importer of Record under DDP, so duty is paid at the
 * border by Mercenta and recovered from the brand.
 */
export const SHIPPING_INCOTERM = "DDP";

/**
 * §P7 (2026-12-11) — REPOINTED, AND THE INVENTED FIGURE REMOVED.
 *
 * This module USED to declare:
 *
 *     export const IMPORT_DUTY_RATE_PCT_PLACEHOLDER = 4.5;
 *
 * a flat 4.5% import duty with **no HS code, no commodity classification and no
 * source** — an invention presented as a calculation, and the very defect the
 * owner rule `data-must-be-real-sources` forbids. It has been REMOVED, not
 * relabelled.
 *
 * The duty rate now has a real owner that produces it from the publisher:
 *   · `src/config/ukGlobalTariff.ts`  — the measured UK Global Tariff rates, cited
 *                                       to HMRC's own UK Trade Tariff API, with the
 *                                       date they were read;
 *   · `src/lib/shipping/dutyEngine.ts` — the ONE place a duty rate is resolved,
 *                                       which REFUSES to answer when the goods are
 *                                       not classified to a single rate;
 *   · `src/lib/shipping/landedCost.ts` — the ONE place a landed cost is composed,
 *                                       with postponed VAT accounting.
 *
 * The old contract (a number in this file) is recorded here so the change is
 * reviewable, and `scripts/validate-single-source-of-truth.mjs` was REPOINTED —
 * not weakened — to pin the duty rate in its NEW owner.
 */

export const SHIPPING_COMMERCIAL_TERMS = {
  /** Placeholder flag — true until finance signs the real terms off. */
  placeholder: true,
  /** Negotiated discount off the carrier list cost, by carrier (fraction). */
  negotiatedDiscountPct: {
    dhl: 0.4,
    fedex: 0.4,
    palletline: 0.25,
    /* §AMAZON FREIGHT (2026-12-12) — 0, and that is the HONEST value: no contract has been signed
       with Amazon Freight yet, so no discount is agreed. It is registered as DEMO_DATA and MUST be
       replaced by the signed contract value.
       §DEFECT FIXED IN THE SAME CHANGE: this object (and `markUpPct`) used to end
       `} as Record<PolicyCarrierId, number>`. The CAST silenced the compiler, so adding a carrier to
       the policy left its key MISSING here and `negotiatedDiscountPct[carrier]` evaluated to
       `undefined` — arithmetic on it yields NaN money. The casts are REMOVED, so the type is now
       `Record<PolicyCarrierId, number>` honestly and the compiler REFUSES a carrier with no discount. */
    amazon_freight: 0,
  },
  /** Mercenta freight mark-up — DERIVED from the ONE number above. */
  markUpPct: {
    dhl: SHIPPING_COMMISSION_FRACTION,
    fedex: SHIPPING_COMMISSION_FRACTION,
    palletline: SHIPPING_COMMISSION_FRACTION,
    amazon_freight: SHIPPING_COMMISSION_FRACTION,
  },
  /** Fixed handling fee per shipment (GBP). Placeholder. */
  handlingFeeGbp: 0,
  /** Fuel/surcharge fraction of the discounted cost. Placeholder. */
  surchargePct: 0,
  /** VAT treatment for shipping. */
  vatTreatment: "standard" as "standard" | "zero_rated" | "exempt" | "not_applicable",
  /** Standard UK VAT rate (fraction) — DERIVED from the VAT owner (./vat). */
  vatRate: UK_STANDARD_VAT_RATE_PCT / 100,
} as const;

export type ShippingCommercialTerms = typeof SHIPPING_COMMERCIAL_TERMS;

/**
 * §P0 (2026-12-10) — THE ONE CARTON PROFILE.
 *
 * How many units Mercenta packs in one carton, and the default carton box.
 * Declared ONCE because the wizard, the PO fulfilment modal and the server quote
 * EACH computed `Math.ceil(units / 6)` and their own 40x30x25 box, so a change
 * in one place silently disagreed with the others. It lives in this
 * dependency-free module so the plain-node server reads the SAME rule.
 */
export const UNITS_PER_CARTON = 6;

/** Cartons required for a number of units — the ONE implementation of the rule. */
export function cartonsForUnits(units: number): number {
  return Math.max(1, Math.ceil(units / UNITS_PER_CARTON));
}

/**
 * Default carton box (cm) used when a consignment declares no dimensions.
 *
 * §P0 (2026-12-10) — the server fallback used height 25 while the wizard default
 * used 28: they DISAGREED. The wizard visible default (28) is kept so no
 * brand-visible default changes; the server now reads this same constant.
 */
export const DEFAULT_CARTON_DIMENSIONS_CM = { length: 40, width: 30, height: 28 } as const;
