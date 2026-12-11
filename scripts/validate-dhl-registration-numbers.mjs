#!/usr/bin/env node
/**
 * GATE — DHL REGISTRATION NUMBERS COME FROM THE SINGLE COMPANY OWNER (2026-12-10).
 *
 * THE DEFECT THIS EXISTS FOR. The DHL booking payload sent NO registration numbers
 * at all, and the email describing the 8008 error showed an INVENTED placeholder
 * (GB12345). A placeholder is worse than a missing field: it looks like a real
 * registration number, so it can be accepted silently and attach a consignment to a
 * tax identity that is not ours.
 *
 * THE CONTRACT: the VAT number (GB532445309) and the EORI (GB532445309000) have ONE
 * owner — src/config/company.ts — and the payload builder READS them. The builder may
 * not hold its own copy, and it must FAIL CLOSED if a placeholder ever reaches it.
 *
 * This gate reads the SOURCE (not a retyped list), so it cannot drift.
 */
import { readFileSync, existsSync } from "node:fs";

const BUILDER = "src/lib/shipping/dhlAdapterPayload.ts";
const OWNER = "src/config/company.ts";
const PROXY = "server/dhlApiProxy.ts";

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

const builder = read(BUILDER);
const owner = read(OWNER);

check("the payload builder exists at " + BUILDER, builder.length > 0);
check("the company owner exists at " + OWNER, owner.length > 0);

// A check that finds NOTHING is a FAILURE, not a pass.
if (!builder.length || !owner.length) {
  console.log("");
  console.log("DHL_REGISTRATION_NUMBERS: FAIL \u2014 a source this gate reads does not exist");
  process.exit(1);
}

// 1. the owner declares the REAL values
check("the company owner declares VAT GB532445309", /vatNumber:\s*'GB532445309'/.test(owner));
check("the company owner declares EORI GB532445309000", /eoriNumber:\s*'GB532445309000'/.test(owner));
check("the EORI is marked INTERNAL only (never published)", /eoriPublicationAllowed:\s*false/.test(owner));

// 2. the builder READS them from the owner
check("the builder imports the company owner", /from "\.\.\/\.\.\/config\/company"/.test(builder));
check("the builder reads vatNumber from the owner", /COMPANY_TAX_REGISTRATION\.vatNumber/.test(builder));
check("the builder reads eoriNumber from the owner", /COMPANY_TAX_REGISTRATION\.eoriNumber/.test(builder));

// 3. the builder holds NO hardcoded copy of a registration number
const literals = [
  '"GB532445309"',
  "'GB532445309'",
  '"GB532445309000"',
  "'GB532445309000'",
  '"GB12345"',
  "'GB12345'",
  '"GB123456789"',
  "'GB123456789'",
];
for (const lit of literals) {
  check("the builder does not hardcode " + lit, !builder.includes(lit));
}

// 4. the numbers are actually SENT on the shipper
check("the builder sends registrationNumbers on the shipper", /registrationNumbers:\s*shipperRegs/.test(builder));

// 5. the placeholder guard exists and the builder FAILS CLOSED on it
check("a placeholder registration pattern is declared", /PLACEHOLDER_REGISTRATION_PATTERN/.test(builder));
check("the builder refuses a placeholder registration number", /REGISTRATION_NUMBER_IS_A_PLACEHOLDER/.test(builder));
check("the placeholder guard is evaluated before the payload is built", builder.indexOf("PLACEHOLDER_REGISTRATION_PATTERN.test") < builder.indexOf("const payload = {"));

// 6. the issuer country is DERIVED, not typed twice
check("the issuer country code is derived from the number", /issuerCountryCode:\s*countryOf\(/.test(builder));

// 7. the adapter proxy must not carry its own registration numbers
const proxy = read(PROXY);
if (proxy.length) {
  check("the adapter proxy declares no registration numbers of its own", !/registrationNumbers/.test(proxy));
}

console.log("");
if (failures === 0) {
  console.log("DHL_REGISTRATION_NUMBERS: PASS \u2014 " + assertions + " assertion(s), 0 failure(s)");
} else {
  console.log("DHL_REGISTRATION_NUMBERS: FAIL \u2014 " + failures + " of " + assertions + " assertion(s) failed");
  process.exit(1);
}
