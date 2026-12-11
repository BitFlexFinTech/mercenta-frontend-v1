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
import { COMPANY_TAX_REGISTRATION } from "../../config/company";
import { isDhlProductAllowed, dhlProductsForDirection } from "./dhlProducts";
import { northernIrelandOverrides } from "./dhlLaneRules";

/**
 * §REGISTRATION NUMBERS — THE SINGLE COMPANY OWNER, NEVER A PLACEHOLDER (2026-12-10).
 *
 * WHY THIS FUNCTION EXISTS. The first draft of the booking payload sent no
 * registration numbers at all, and the email describing the 8008 error showed
 * invented placeholders (GB12345). A placeholder that reaches DHL is worse than a
 * missing field: it looks like a real registration and can be accepted silently,
 * attaching the consignment to a tax identity that is not ours.
 *
 * The values are READ from src/config/company.ts — the one owner of the VAT number
 * and the EORI — so this file can never hold its own copy. The issuer country is
 * DERIVED from the number's own country prefix, never typed a second time.
 *
 * GATED by scripts/validate-dhl-registration-numbers.mjs, which fails if a
 * placeholder literal is reachable here.
 */
export function dhlShipperRegistrationNumbers(): Array<{ number: string; issuerCountryCode: string; typeCode: string }> {
  const vat = COMPANY_TAX_REGISTRATION.vatNumber;
  const eori = COMPANY_TAX_REGISTRATION.eoriNumber;
  const countryOf = (value: string) => value.slice(0, 2).toUpperCase();
  const out: Array<{ number: string; issuerCountryCode: string; typeCode: string }> = [];
  if (vat) out.push({ number: vat, issuerCountryCode: countryOf(vat), typeCode: "VAT" });
  if (eori) out.push({ number: eori, issuerCountryCode: countryOf(eori), typeCode: "EOR" });
  return out;
}

/** A registration number that is obviously not a real one. Gated; never sent. */
export const PLACEHOLDER_REGISTRATION_PATTERN = /^(GB12345|GB123456789|TEST|TBC|XXX+|123456|PLACEHOLDER)$/i;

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
  /** The RECEIVER's own IMS registration number, required on a Northern Ireland lane.
   *  Supplied by the caller; never invented here. */
  receiverImsNumber?: string;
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
  /* §NI LANE (measured from DHL's own NI collection). A GB -> BT consignment is NOT
   * plain domestic: it needs product 3, service WY, a receiver IMS registration and
   * receiver typeCode direct_consumer. The override is applied here, so the plain
   * domestic product check does not reject the NI code. */
  const ni = northernIrelandOverrides(input.receiver.address);
  const productCode = ni ? ni.productCode : input.productCode;
  if (!ni && !isDhlProductAllowed(input.direction, productCode)) {
    return {
      ok: false,
      error:
        "PRODUCT_CODE_NOT_OFFERED_ON_THIS_LANE — DHL offers " +
        dhlProductsForDirection(input.direction).join("/") +
        " on a " + input.direction + " lane; refusing productCode " + productCode + ".",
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
  const shipperRegs = dhlShipperRegistrationNumbers();
  const placeholder = shipperRegs.find((r) => PLACEHOLDER_REGISTRATION_PATTERN.test(r.number));
  if (placeholder) {
    return {
      ok: false,
      error:
        "REGISTRATION_NUMBER_IS_A_PLACEHOLDER — refusing to send \"" +
        placeholder.number +
        "\". The VAT number and the EORI are owned by src/config/company.ts and must never be invented.",
    };
  }
  const payload = {
    plannedShippingDateAndTime: input.plannedShippingDateAndTime,
    pickup: { isRequested: false },
    productCode,
    accounts: [{ typeCode: "shipper", number: account }],
    ...(ni ? { valueAddedServices: ni.valueAddedServices } : {}),
    customerDetails: {
      shipperDetails: Object.assign(
        {
          postalAddress: { ...input.shipper.address },
          contactInformation: { ...input.shipper.contact },
        },
        shipperRegs.length ? { registrationNumbers: shipperRegs } : {}
      ),
      receiverDetails: Object.assign(
        {
          postalAddress: { ...input.receiver.address },
          contactInformation: { ...input.receiver.contact },
        },
        ni ? { typeCode: ni.receiverTypeCode } : {},
        /* The IMS number belongs to the RECEIVER and is never invented: it is sent
         * only when the caller supplies it. An NI booking without it is incomplete,
         * which is the honest state — not a fabricated registration. */
        ni && input.receiverImsNumber
          ? {
              registrationNumbers: [
                {
                  number: input.receiverImsNumber,
                  issuerCountryCode: input.receiver.address.countryCode,
                  typeCode: ni.receiverRegistrationTypeCode,
                },
              ],
            }
          : {}
      ),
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
