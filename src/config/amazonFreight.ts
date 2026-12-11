/**
 * §AMAZON FREIGHT (2026-12-12) — THE ONE OWNER OF MERCENTA'S AMAZON FREIGHT STRUCTURE.
 *
 * WHY THIS FILE EXISTS. Amazon Freight UK **approved Mercenta's account on 2026-12-11** (credit
 * approval; the account manager is arranging account verification, and the account number is needed
 * for the ASN). API or EDI access is **NOT confirmed** and is being requested. So the platform must
 * carry the carrier's IDENTITY, its SERVICE TYPES and its CREDIT POSITION **now**, while every call
 * that would reach Amazon stays behind a switch that FAILS CLOSED.
 *
 * THE OWNER'S INSTRUCTION (2026-12-12, recorded): build the SHELL only — one Amazon Freight adapter
 * and one config owner for its account details (**identifiers only; secrets in the Vault**), added to
 * the carrier policy as "pending, awaiting API access and account verification" and **greyed out** in
 * the carrier filter. Service types **FTL and LTL**, with the rule that **LTL is inbound to Amazon
 * fulfilment centres only**. Quotes and booking are **a switch that fails closed**; nothing real is
 * called. Brands see **"Amazon Freight"** as the carrier name — **never** our account, our credit
 * limit or our raw cost.
 *
 * WHY IT IMPORTS NOTHING FROM THE `@/` ALIAS. The plain-node Express server cannot resolve `@/`, so —
 * following the §P0 precedent (`shippingCommercial.ts`) — this owner is dependency-free and BOTH
 * runtimes read it.
 *
 * ── WHAT IS *NOT* KNOWN, AND IS THEREFORE `null` RATHER THAN INVENTED ──────────────────────────────
 * A missing fact is a `null` with a `pending` state and a stated basis. It is NEVER a plausible-looking
 * number: `business-numbers-register.md` forbids an invented figure, and a guessed account number or
 * credit limit would be indistinguishable from a real one once it reached a customs declaration.
 */

/** Identifiers and states only — never a secret. Secrets live in the Vault, by NAME. */
export type AmazonFreightFactState = "known" | "pending";

/**
 * THE ACCOUNT NUMBER. **PENDING.** The owner's 2026-12-12 instruction says the account manager is
 * arranging account verification and that the account number is needed for the ASN — so it is not yet
 * held. It is `null` so that every caller must handle "we do not have it" explicitly.
 */
export const AMAZON_FREIGHT_ACCOUNT_NUMBER: string | null = null;

/** Why the account number is null. Declared once so no surface invents its own reason. */
export const AMAZON_FREIGHT_ACCOUNT_NUMBER_BASIS =
  "Amazon Freight approved Mercenta's account (credit approval, 2026-12-11) and account verification is being arranged; the account number has not yet been supplied. It is REQUIRED for the ASN, so an ASN cannot be produced until it arrives.";

/**
 * THE VAULT SECRET **NAMES** that will activate live Amazon Freight access. Only the names are written
 * here — the values are entered in Super Admin and stored in the Vault, never in a file.
 */
export const AMAZON_FREIGHT_CREDENTIAL_SECRET_NAMES: readonly string[] = [
  "AMAZON_FREIGHT_CLIENT_ID",
  "AMAZON_FREIGHT_CLIENT_SECRET",
  "AMAZON_FREIGHT_ACCOUNT_NUMBER",
];

/**
 * THE CARRIER NAME A BRAND SEES. The brand is told the carrier — it is never told our account number,
 * our credit limit, our negotiated rate or our raw cost (`§CORRECTION`, 2026-12-12).
 */
export const AMAZON_FREIGHT_BRAND_FACING_NAME = "Amazon Freight";

/* ── THE SERVICE TYPES, AND THE ONE RULE THAT CONSTRAINS THEM ─────────────────────────────────── */

/** FTL = Full Truck Load (a whole trailer). LTL = Less Than Truck Load (a part load). */
export type AmazonFreightServiceType = "FTL" | "LTL";

export interface AmazonFreightServiceTypeEntry {
  id: AmazonFreightServiceType;
  /** The expansion, so no surface writes its own. */
  expansion: string;
  /** Where this service may deliver. LTL is INBOUND TO AMAZON FULFILMENT CENTRES ONLY. */
  permittedDestinations: readonly ("amazon_fulfilment_centre" | "any")[];
  /** Why the constraint exists — never restated elsewhere. */
  rule: string;
}

export const AMAZON_FREIGHT_SERVICE_TYPES: readonly AmazonFreightServiceTypeEntry[] = [
  {
    id: "FTL",
    expansion: "Full Truck Load",
    permittedDestinations: ["any"],
    rule: "A whole trailer, so it is not restricted to Amazon sites.",
  },
  {
    id: "LTL",
    expansion: "Less Than Truck Load",
    permittedDestinations: ["amazon_fulfilment_centre"],
    rule: "LTL is INBOUND TO AMAZON FULFILMENT CENTRES ONLY. Owner instruction 2026-12-12.",
  },
] as const;

/**
 * THE ONE ANSWER to "may this service type be used for this destination?". FAILS CLOSED: an unknown
 * service type, or an unknown destination, is REFUSED rather than allowed.
 */
export function amazonFreightServiceAllowed(
  serviceType: string,
  destination: string
): boolean {
  const entry = AMAZON_FREIGHT_SERVICE_TYPES.find((s) => s.id === serviceType);
  if (!entry) return false;
  if (destination !== "amazon_fulfilment_centre" && destination !== "any") return false;
  /* §DEFECT FIXED (2026-12-12, found by the gate's first run): this used to end
     `... || entry.permittedDestinations.includes("amazon_fulfilment_centre")`, which returned TRUE for
     LTL on ANY destination — the exact rule it exists to enforce, inverted. The destination must be
     the one tested. A service that permits `any` is allowed everywhere; otherwise the ACTUAL
     destination must be on its list. */
  if (entry.permittedDestinations.includes("any")) return true;
  return entry.permittedDestinations.includes(destination as "amazon_fulfilment_centre");
}

/* ── THE CREDIT POSITION — A MERCENTA-INTERNAL FIGURE, NEVER GUESSED, NEVER SHOWN TO A BRAND ───── */

/**
 * THE APPROVED CREDIT LIMIT (GBP). **SUPPLIED by the owner on 2026-12-12 — a MERCENTA-INTERNAL figure:
 * Super Admin only, NEVER a public or brand-facing surface.**
 *
 * The 2026-12-12 owner instruction was to "register the approved credit limit in the Numbers Register
 * as a Mercenta internal figure, Super Admin only". NO project record held the figure at the time
 * (searched 2026-12-12), so it was left `null` and recorded under the register `pendingNumbers` list
 * rather than GUESSED. **The owner has since supplied it from the Amazon Freight approval e-mail**, and
 * it is now REGISTERED in `numbers-register.json` with its source named.
 *
 * THE TYPE STAYS `number | null` ON PURPOSE. `scripts/validate-amazon-freight.mjs` reads this value
 * through a pattern matching this declaration (the constant name, its type, then its value), and
 * `amazonFreightCreditPosition` still handles the null branch defensively. Narrowing the type would
 * BLIND the safety gate that keeps this figure off every public and brand-facing surface.
 */
export const AMAZON_FREIGHT_CREDIT_LIMIT_GBP: number | null = 2000;

/** Where the limit comes from — declared once, so no surface invents its own source. */
export const AMAZON_FREIGHT_CREDIT_LIMIT_BASIS =
  "Amazon Freight approved the Mercenta account for credit on 2026-12-11, and the approval e-mail addressed to the company (its legal name is owned by src/config/company.ts) states an approved limit of GBP 2,000.00. The owner supplied that figure on 2026-12-12. It is registered in numbers-register.json as a Mercenta-INTERNAL figure: Super Admin only, and NEVER shown on a public or brand-facing surface.";

/**
 * THE APPROACH THRESHOLD — the fraction of the limit at which committed bookings raise a warning.
 *
 * **STATUS: UNEXPLAINED.** The owner asked for "a warning when committed bookings approach it" but did
 * not state the percentage, and no project record does either. `0.8` is a DELIBERATE PLACEHOLDER chosen
 * only so the mechanism is complete and testable — it is registered in `numbers-register.json` with
 * status **UNEXPLAINED** and `decidedBy` recording that the owner must confirm it. It is NEVER
 * presented as an agreed term.
 */
export const AMAZON_FREIGHT_CREDIT_APPROACH_FRACTION = 0.8;

/** The credit position of a set of committed bookings. Every state is explicit; none is "fine". */
export type AmazonFreightCreditState =
  | "limit_not_set"
  | "within_limit"
  | "approaching_limit"
  | "over_limit";

export interface AmazonFreightCreditPosition {
  state: AmazonFreightCreditState;
  /** The limit, or null when it is not known. */
  limitGbp: number | null;
  /** What is committed so far. */
  committedGbp: number;
  /** Committed as a fraction of the limit — null when the limit is unknown. */
  usedFraction: number | null;
  /** The sentence an operator sees. Never contains a brand-facing claim. */
  message: string;
}

/**
 * THE ONE ANSWER to "where are we against the credit limit?". **FAILS CLOSED:** when the limit is not
 * known the state is `limit_not_set` — never `within_limit` — because "we cannot tell" must never read
 * as "we are safe".
 */
export function amazonFreightCreditPosition(committedGbp: number): AmazonFreightCreditPosition {
  const committed = Number.isFinite(committedGbp) && committedGbp > 0 ? committedGbp : 0;
  if (AMAZON_FREIGHT_CREDIT_LIMIT_GBP === null) {
    return {
      state: "limit_not_set",
      limitGbp: null,
      committedGbp: committed,
      usedFraction: null,
      message:
        "The approved Amazon Freight credit limit is NOT recorded in this project, so the platform cannot say how much headroom is left. The committed figure is shown; the limit must be supplied before this warning can work.",
    };
  }
  const limit = AMAZON_FREIGHT_CREDIT_LIMIT_GBP;
  const usedFraction = limit > 0 ? committed / limit : 1;
  if (committed > limit) {
    return {
      state: "over_limit",
      limitGbp: limit,
      committedGbp: committed,
      usedFraction,
      message: "Committed Amazon Freight bookings are OVER the approved credit limit.",
    };
  }
  if (usedFraction >= AMAZON_FREIGHT_CREDIT_APPROACH_FRACTION) {
    return {
      state: "approaching_limit",
      limitGbp: limit,
      committedGbp: committed,
      usedFraction,
      message: "Committed Amazon Freight bookings are APPROACHING the approved credit limit.",
    };
  }
  return {
    state: "within_limit",
    limitGbp: limit,
    committedGbp: committed,
    usedFraction,
    message: "Committed Amazon Freight bookings are within the approved credit limit.",
  };
}

/* ── THE ACCESS SWITCH — NOTHING REAL IS CALLED UNTIL AMAZON CONFIRMS ACCESS ───────────────────── */

/** Where Amazon Freight access stands. `pending` means NO live call is permitted anywhere. */
export type AmazonFreightAccessState = "pending" | "granted";

/**
 * **PENDING.** API or EDI access is NOT confirmed and is being requested (owner, 2026-12-12), and the
 * account verification is still being arranged. While this is `pending`, every quote and every booking
 * REFUSES — the switch fails closed, and no outbound call is made.
 */
export const AMAZON_FREIGHT_ACCESS: AmazonFreightAccessState = "pending";

/** Why access is pending — declared once. */
export const AMAZON_FREIGHT_ACCESS_BASIS =
  "Amazon Freight API/EDI access is NOT confirmed and has been requested; account verification is being arranged by the account manager. Until Amazon confirms access, quotes and booking REFUSE and no outbound call is made.";

/**
 * THE ONE ANSWER to "may the platform call Amazon Freight?". FALSE until access is `granted` AND a
 * credential is present. A caller that ignores this is the defect; there is no second switch.
 */
export function amazonFreightApiAccessible(): boolean {
  return AMAZON_FREIGHT_ACCESS === "granted";
}
