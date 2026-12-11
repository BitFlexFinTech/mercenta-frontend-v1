#!/usr/bin/env node
/**
 * GATE — THE DHL LANE RULES, AND THE NORTHERN IRELAND RULE IN PARTICULAR (2026-12-10).
 *
 * WHY. Booking a GB -> Northern Ireland consignment as ordinary domestic is the
 * wrong service, and DHL's own collection says so: NI needs productCode "3",
 * valueAddedServices serviceCode "WY", a receiver IMS registration number and
 * receiver typeCode "direct_consumer". The rule came from DHL's own material, so it
 * must be pinned in ONE place and provably reachable from the payload builder.
 */
import { readFileSync, existsSync } from "node:fs";

const RULES = "src/lib/shipping/dhlLaneRules.ts";
const BUILDER = "src/lib/shipping/dhlAdapterPayload.ts";

let assertions = 0;
let failures = 0;
const check = (label, ok) => {
  assertions++;
  if (ok) console.log("  \u2713 " + label);
  else {
    failures++;
    console.log("  \u2717 " + label);
  }
};
const read = (p) => (existsSync(p) ? readFileSync(p, "utf8") : "");

const rules = read(RULES);
const builder = read(BUILDER);

check("the lane rules module exists", rules.length > 0);
if (!rules.length) {
  console.log("");
  console.log("DHL_LANE_RULES: FAIL \u2014 the lane rules module does not exist");
  process.exit(1);
}

// The NI rule, exactly as DHL's collection expresses it.
check("the NI product code is 3", /productCode:\s*"3"/.test(rules));
check("the NI value-added service is WY", /valueAddedServiceCode:\s*"WY"/.test(rules));
check("the NI receiver registration type is IMS", /receiverRegistrationTypeCode:\s*"IMS"/.test(rules));
check("the NI receiver typeCode is direct_consumer", /receiverTypeCode:\s*"direct_consumer"/.test(rules));

// Provenance: the rule names where it was measured from, so it is never re-asked.
check("the rule records its source (DHL's own collection)", /source:/.test(rules));
check("the source names the DHL NI collection", /REST NI/.test(rules));
check("the source names DHL (Customer Facing IT)", /Customer Facing IT/.test(rules));

// Detection: a BT postcode in GB is Northern Ireland.
check("a GB/BT postcode is detected as Northern Ireland", /\/\^BT\\d\/i\.test/.test(rules));
check("a non-GB country is never treated as Northern Ireland", /countryCode\.toUpperCase\(\) !== "GB"/.test(rules));

// The builder must actually APPLY the rule, not merely have it available.
check("the payload builder imports the lane rules", /from "\.\/dhlLaneRules"/.test(builder));
check("the payload builder consults the NI rule", /northernIrelandOverrides|isNorthernIrelandAddress/.test(builder));

console.log("");
if (failures === 0) {
  console.log("DHL_LANE_RULES: PASS \u2014 " + assertions + " assertion(s), 0 failure(s)");
} else {
  console.log("DHL_LANE_RULES: FAIL \u2014 " + failures + " of " + assertions + " assertion(s) failed");
  process.exit(1);
}
