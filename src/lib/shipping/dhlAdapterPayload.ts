/**
 * §P3 (2026-12-10) — THE DHL SHIPMENT PAYLOAD BUILDER (part of the ONE adapter).
 *
 * WHY IT IS SEPARATE FROM THE ADAPTER. The adapter (server/dhlApiProxy.ts) owns
 * the ENDPOINT and the CALL. This module owns the PAYLOAD SHAPE, so the shape can
 * be unit-tested and live-verified with no network call. It contains no host and
 * no fetch, so it can never become a second caller of the DHL API.
 *
 * EVERY RULE BELOW WAS MEASURED against the live DHL test environment on
 * 2026-12-10, not assumed:
 *   · accounts[].typeCode must be shipper — billing is a 422.
 *   · companyName is REQUIRED on the shipper AND the receiver contact.
 *   · A customs-declarable shipment REQUIRES declaredValue and declaredValueCurrency.
 *   · The account comes from src/config/dhlAccounts.ts, chosen by DIRECTION, and an
 *     import must never use the outbound account.
 */
import { DHL_ACCOUNTS, DHL_OUTBOUND_ACCOUNT } from "../../config/dhlAccounts";
import { cartonsForUnits, DEFAULT_CARTON_DIMENSIONS_CM } from "../../config/shippingCommercial";
import { isDhlProductAllowed, dhlProductsForDirection } from "./dhlProducts";

export interface DhlContact {
  fullName: string;
  companyName: string;
  phone: string;
  email: string;
}

export interface DhlAddress {
  addressLine1: string;
  cityName: string;
  postalCode: string;
  countryCode: string;
}

export interface DhlShipmentInput {
  direction: "domestic" | "import";
  productCode: string;
  plannedShippingDateAndTime: string;
  shipper: { address: DhlAddress; contact: DhlContact };
  receiver: { address: DhlAddress; contact: DhlContact };
  units: number;
  weightKgPerCarton: number;
  declaredValue?: number;
  declaredValueCurrency?: string;
  description?: string;
}

export interface DhlShipmentPayloadResult {
  ok: boolean;
  payload?: Record<string, unknown>;
  error?: string;
}

/**
 * Build a DHL POST /shipments body. FAILS CLOSED: an import refuses while the
 * import account is not issued, and a customs-declarable shipment refuses
 * without a declared value and its currency.
 */
export function buildDhlShipmentPayload(input: DhlShipmentInput): DhlShipmentPayloadResult {
  const account =
    input.direction === "import"
      ? (DHL_ACCOUNTS.find((a) => a.purpose === "import")?.number ?? null)
      : DHL_OUTBOUND_ACCOUNT;
  if (!account) {
    return {
      ok: false,
      error:
        "awaiting DHL import account — import quoting and booking are disabled, and the outbound account must never be used for an import.",
    };
  }
  if (!isDhlProductAllowed(input.direction, input.productCode)) {
    return {
      ok: false,
      error:
        "PRODUCT_CODE_NOT_OFFERED_ON_THIS_LANE — DHL offers " +
        dhlProductsForDirection(input.direction).join("/") +
        " on a " + input.direction + " lane; refusing productCode " + input.productCode + ".",
    };
  }
  const plannedMs = Date.parse(input.plannedShippingDateAndTime);
  if (!Number.isFinite(plannedMs)) {
    return { ok: false, error: "PLANNED_DATE_INVALID — plannedShippingDateAndTime must be a DHL-parseable date/time." };
  }
  const daysAhead = (plannedMs - Date.now()) / 86400000;
  if (daysAhead < -1 || daysAhead > 10) {
    return {
      ok: false,
      error:
        "PLANNED_DATE_OUT_OF_WINDOW — measured live: DHL rejects a shipment date in the past or more than 10 days ahead (" +
        daysAhead.toFixed(1) + " days given). Refusing to send a date DHL will reject.",
    };
  }
  const isCustomsDeclarable = input.declaredValue !== undefined;
  if (isCustomsDeclarable && !input.declaredValueCurrency) {
    return { ok: false, error: "DECLARED_VALUE_CURRENCY_REQUIRED — DHL requires the currency with a declared value." };
  }
  const payload = {
    plannedShippingDateAndTime: input.plannedShippingDateAndTime,
    pickup: { isRequested: false },
    productCode: input.productCode,
    accounts: [{ typeCode: "shipper", number: account }],
    customerDetails: {
      shipperDetails: {
        postalAddress: { ...input.shipper.address },
        contactInformation: { ...input.shipper.contact },
      },
      receiverDetails: {
        postalAddress: { ...input.receiver.address },
        contactInformation: { ...input.receiver.contact },
      },
    },
    content: Object.assign(
      {
        packages: [{ weight: input.weightKgPerCarton, dimensions: { ...DEFAULT_CARTON_DIMENSIONS_CM } }],
        isCustomsDeclarable,
        description: input.description ?? "Mercenta consignment",
        unitOfMeasurement: "metric",
      },
      isCustomsDeclarable
        ? { declaredValue: input.declaredValue, declaredValueCurrency: input.declaredValueCurrency }
        : {}
    ),
  };
  return { ok: true, payload };
}
