/**
 * §P3 — THE DHL LANE RULES (2026-12-10). ONE owner of the per-lane booking rules.
 *
 * WHERE THIS CAME FROM. Measured from DHL's OWN Postman collection
 * (`MyDHL API- REST NI.postman_collection.json`, supplied by Kieran, Customer Facing
 * IT, DHL International UK) and the accompanying `Service Breakdown Full - RESTv2(NI)`
 * document — NOT assumed. It is the answer to the question we had put to DHL.
 *
 * THE NORTHERN IRELAND RULE (the one that is easy to get wrong). A GB -> Northern
 * Ireland consignment is NOT a plain domestic booking. DHL requires:
 *   · productCode "3"                          (not the domestic N/1/C/7 family)
 *   · valueAddedServices [{ serviceCode: "WY" }]
 *   · a receiver registration number of type "IMS"
 *   · receiver typeCode "direct_consumer"
 * Booking NI as ordinary domestic is silently the wrong service, so this module is
 * the ONE place the rule lives and the payload builder reads it from here.
 *
 * GATED by scripts/validate-dhl-lane-rules.mjs.
 */

/** The Northern Ireland lane, exactly as DHL's own collection expresses it. */
export const DHL_NI_LANE_RULE = {
  productCode: "3",
  valueAddedServiceCode: "WY",
  receiverRegistrationTypeCode: "IMS",
  receiverTypeCode: "direct_consumer",
  /** Where the rule was measured from — so it can always be checked, never re-asked. */
  source:
    "DHL Postman collection 'MyDHL API- REST NI' + 'Service Breakdown Full - RESTv2(NI)', supplied by Kieran (Customer Facing IT, DHL International UK), 2026-12-10",
} as const;

/** A GB postcode beginning BT is Northern Ireland. Case- and space-insensitive. */
export function isNorthernIrelandAddress(address: { countryCode: string; postalCode: string }): boolean {
  if (address.countryCode.toUpperCase() !== "GB") return false;
  return /^BT\d/i.test(address.postalCode.replace(/\s+/g, ""));
}

/**
 * The NI overrides for a booking, or null when the lane is not Northern Ireland.
 * The caller applies these INSTEAD of the plain domestic settings.
 */
export function northernIrelandOverrides(address: { countryCode: string; postalCode: string }): {
  productCode: string;
  valueAddedServices: Array<{ serviceCode: string }>;
  receiverRegistrationTypeCode: string;
  receiverTypeCode: string;
} | null {
  if (!isNorthernIrelandAddress(address)) return null;
  return {
    productCode: DHL_NI_LANE_RULE.productCode,
    valueAddedServices: [{ serviceCode: DHL_NI_LANE_RULE.valueAddedServiceCode }],
    receiverRegistrationTypeCode: DHL_NI_LANE_RULE.receiverRegistrationTypeCode,
    receiverTypeCode: DHL_NI_LANE_RULE.receiverTypeCode,
  };
}
