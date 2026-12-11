/**
 * §AMAZON FREIGHT (2026-12-12) — THE ONE AMAZON FREIGHT ADAPTER (mock-first, FAILS CLOSED).
 *
 * THE SHELL THE OWNER ASKED FOR. Amazon Freight approved Mercenta's account on 2026-12-11, but API or
 * EDI access is **NOT confirmed** and account verification is still being arranged. So this adapter
 * exists, is wired, and **calls nothing**: quotes and booking sit behind the switch in
 * `src/config/amazonFreight.ts` (`amazonFreightApiAccessible()`), which is `false` until Amazon
 * confirms access.
 *
 * THE SWAP SEAM (`.clinerules/02-mock-first-policy.md`). One interface, two implementations, one
 * factory. Nothing outside this module knows which is active, and swapping mock → real needs **no code
 * change anywhere else** — only the access state and the credential.
 *
 * WHY THE MOCK'S **BOOKING** ALSO REFUSES. A simulated booking would create a shipment record that
 * claims a real carrier accepted real goods — the exact class of falsehood the mock-first policy
 * forbids. While API access is pending, a REAL booking is made **by hand in the Amazon Freight portal**
 * and entered once through the manual-booking record (see `recordManualAmazonFreightBooking`), which
 * posts to the shipping accounting bridge. So: the mock may show a SIMULATED quote, and nothing may
 * claim a booking.
 */

import {
  AMAZON_FREIGHT_BRAND_FACING_NAME,
  AMAZON_FREIGHT_CREDENTIAL_SECRET_NAMES,
  amazonFreightApiAccessible,
  amazonFreightServiceAllowed,
  type AmazonFreightServiceType,
} from "../../config/amazonFreight";

/** Where a consignment may be delivered. LTL is restricted to Amazon fulfilment centres. */
export type AmazonFreightDestination = "amazon_fulfilment_centre" | "any";

export interface AmazonFreightQuoteRequest {
  serviceType: AmazonFreightServiceType | string;
  destination: AmazonFreightDestination | string;
  /** Total weight in kilograms. */
  totalWeightKg: number;
  /** Number of pallets (FTL and LTL are palletised). */
  palletCount: number;
  /** Optional pickup postcode area, for the simulated lane. */
  originPostcode?: string;
}

/** A refusal is a VALUE, never an exception — a caller that cannot read it would swallow it. */
export interface AmazonFreightRefusal {
  ok: false;
  refused: true;
  /** A stable machine code, so a surface never parses the sentence. */
  code:
    | "API_ACCESS_PENDING"
    | "CREDENTIAL_MISSING"
    | "SERVICE_TYPE_UNKNOWN"
    | "SERVICE_NOT_PERMITTED_FOR_DESTINATION"
    | "BOOKING_NOT_AVAILABLE"
    | "INVALID_REQUEST";
  message: string;
}

export interface AmazonFreightQuote {
  ok: true;
  /** TRUE for every simulated figure — never presented as a real carrier price. */
  simulated: true;
  serviceType: AmazonFreightServiceType;
  /** The carrier NAME a brand may be told. Never our account, credit limit or raw cost. */
  carrierName: string;
  /** The all-in price Mercenta pays, GBP. */
  totalGbp: number;
  /** The transit time in days. */
  transitDays: number;
  /** The provenance of the figure, so nothing downstream can call it real. */
  provenance: string;
}

export type AmazonFreightQuoteResult = AmazonFreightQuote | AmazonFreightRefusal;

export interface AmazonFreightClient {
  /** Which implementation is active. `simulation` is the ONLY state while access is pending. */
  readonly mode: "simulation" | "live";
  quote(request: AmazonFreightQuoteRequest): Promise<AmazonFreightQuoteResult>;
  /** Book a consignment. REFUSED in every state until Amazon confirms API access. */
  book(request: AmazonFreightQuoteRequest): Promise<AmazonFreightRefusal>;
}

/** A refusal, built once so every refusal carries the same shape. */
function refuse(
  code: AmazonFreightRefusal["code"],
  message: string
): AmazonFreightRefusal {
  return { ok: false, refused: true, code, message };
}

/** The shared pre-flight: both implementations refuse an unknown service type or a forbidden lane. */
function preflight(request: AmazonFreightQuoteRequest): AmazonFreightRefusal | null {
  if (!request || typeof request.serviceType !== "string" || typeof request.destination !== "string") {
    return refuse("INVALID_REQUEST", "An Amazon Freight request must name a service type and a destination.");
  }
  if (!amazonFreightServiceAllowed(request.serviceType, request.destination)) {
    const known = request.serviceType === "FTL" || request.serviceType === "LTL";
    if (!known) {
      return refuse("SERVICE_TYPE_UNKNOWN", `Unknown Amazon Freight service type "${request.serviceType}".`);
    }
    return refuse(
      "SERVICE_NOT_PERMITTED_FOR_DESTINATION",
      "Amazon Freight LTL is INBOUND TO AMAZON FULFILMENT CENTRES ONLY. Choose FTL for any other destination."
    );
  }
  if (!Number.isFinite(request.totalWeightKg) || request.totalWeightKg <= 0) {
    return refuse("INVALID_REQUEST", "An Amazon Freight request needs a positive weight.");
  }
  if (!Number.isFinite(request.palletCount) || request.palletCount <= 0) {
    return refuse("INVALID_REQUEST", "An Amazon Freight request needs a positive pallet count.");
  }
  return null;
}

/**
 * THE SIMULATED CLIENT. Deterministic, makes ZERO network calls, and every figure it returns is
 * labelled `simulated: true` with its provenance. It exists so the platform is demonstrable and
 * testable with NO credential — which is the whole point of the mock-first policy.
 *
 * ITS QUOTE IS SIMULATED AND ITS BOOKING REFUSES. A simulated booking would create a record claiming a
 * real carrier accepted real goods, so the booking path is deliberately unavailable in simulation: a
 * real Amazon Freight booking made by hand in the portal is entered through the manual-booking record.
 */
export class MockAmazonFreightClient implements AmazonFreightClient {
  readonly mode = "simulation" as const;

  async quote(request: AmazonFreightQuoteRequest): Promise<AmazonFreightQuoteResult> {
    const bad = preflight(request);
    if (bad) return bad;
    const serviceType = request.serviceType as AmazonFreightServiceType;
    /* A deterministic simulated price: a per-pallet base plus a weight component. It is a MADE-UP
       figure for the demonstration and is labelled as such — it is never a carrier price. */
    const perPallet = serviceType === "FTL" ? 145 : 92;
    const perKg = serviceType === "FTL" ? 0.04 : 0.09;
    const totalGbp = Math.round((request.palletCount * perPallet + request.totalWeightKg * perKg) * 100) / 100;
    return {
      ok: true,
      simulated: true,
      serviceType,
      carrierName: AMAZON_FREIGHT_BRAND_FACING_NAME,
      totalGbp,
      transitDays: serviceType === "FTL" ? 2 : 3,
      provenance:
        "SIMULATED Amazon Freight quote — a made-up figure produced by the mock adapter for demonstration only. It is NOT a carrier price and must never be presented as one.",
    };
  }

  async book(request: AmazonFreightQuoteRequest): Promise<AmazonFreightRefusal> {
    const bad = preflight(request);
    if (bad) return bad;
    return refuse(
      "BOOKING_NOT_AVAILABLE",
      "Amazon Freight booking is NOT available: API/EDI access is not confirmed. Book by hand in the Amazon Freight portal and record it once through the manual-booking record."
    );
  }
}

/**
 * THE REAL CLIENT. **It refuses everything while access is pending, and it makes no network call at
 * all** — there is no `fetch` in this file, by design. When Amazon confirms access this class becomes
 * the live integration; until then its only job is to refuse honestly.
 */
export class RealAmazonFreightClient implements AmazonFreightClient {
  readonly mode = "live" as const;

  /** A credential is present only when every declared Vault secret name has a value. */
  constructor(private readonly credentialPresent: boolean) {}

  async quote(request: AmazonFreightQuoteRequest): Promise<AmazonFreightQuoteResult> {
    const bad = preflight(request);
    if (bad) return bad;
    if (!amazonFreightApiAccessible()) {
      return refuse(
        "API_ACCESS_PENDING",
        "Amazon Freight API/EDI access is NOT confirmed, so no live quote can be requested. Nothing was called."
      );
    }
    if (!this.credentialPresent) {
      return refuse(
        "CREDENTIAL_MISSING",
        `Amazon Freight access is granted but no credential is stored. Enter ${AMAZON_FREIGHT_CREDENTIAL_SECRET_NAMES.join(", ")} in Super Admin; the values live in the Vault and never in a file.`
      );
    }
    return refuse(
      "API_ACCESS_PENDING",
      "The live Amazon Freight quote path is not implemented yet: access has only just been granted, so no request shape has been agreed with Amazon. Nothing was called."
    );
  }

  async book(request: AmazonFreightQuoteRequest): Promise<AmazonFreightRefusal> {
    const bad = preflight(request);
    if (bad) return bad;
    return refuse(
      "BOOKING_NOT_AVAILABLE",
      "Amazon Freight booking is NOT available: no booking contract has been agreed with Amazon. Book by hand in the portal and record it through the manual-booking record."
    );
  }
}

/**
 * THE ONE FACTORY. The only place that decides which implementation is active.
 *
 * `credentialPresent` is supplied by the caller (the server knows; the browser does not), and defaults
 * to `false` so a caller that forgets it can only ever get the SAFER answer.
 */
export function createAmazonFreightClient(credentialPresent = false): AmazonFreightClient {
  return amazonFreightApiAccessible()
    ? new RealAmazonFreightClient(credentialPresent)
    : new MockAmazonFreightClient();
}
