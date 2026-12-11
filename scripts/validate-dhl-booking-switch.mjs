#!/usr/bin/env node
/**
 * GATE — THE DHL REAL-BOOKING SWITCH IS REAL, DISABLED, AND LABELLED (2026-12-10).
 *
 * THE OWNER'S CONTRACT: booking is "a switch, not a dependency". So (a) ONE place
 * decides, (b) it decides from the ACCOUNT OWNER so turning it on needs no code change,
 * (c) while it is off the booking is SIMULATED and SAYS SO, and (d) if it is ever on
 * without a written live call, the adapter REFUSES rather than pretending.
 */
import { readFileSync, existsSync } from "node:fs";

const ACCOUNTS = "src/config/dhlAccounts.ts";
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

const accounts = read(ACCOUNTS);
const proxy = read(PROXY);

check("the account owner exists", accounts.length > 0);
check("the adapter exists", proxy.length > 0);
if (!accounts.length || !proxy.length) {
  console.log("");
  console.log("DHL_BOOKING_SWITCH: FAIL \u2014 a source this gate reads does not exist");
  process.exit(1);
}

// (a) ONE place decides
check("ONE switch decides real booking", /export function isDhlRealBookingEnabled/.test(accounts));
check("a single booking-status function exists", /export function dhlBookingStatus/.test(accounts));

// (b) it reads the ACCOUNT OWNER, so no code change is needed to turn it on
check("the switch reads the account owner's bookable state", /bookable === "verified"/.test(accounts));
check("the switch does NOT depend on an env var", !/process\.env/.test(accounts));

// the exact wording the owner asked for
check('the disabled label is exactly "awaiting DHL booking enablement"', /DHL_BOOKING_DISABLED_LABEL = "awaiting DHL booking enablement"/.test(accounts));
check("the disabled reason names the measured DHL error 8008", /8008/.test(accounts));

// (c) the adapter uses the switch, and the booking is simulated and labelled
check("the adapter reads the booking switch", /dhlBookingStatus\(\)/.test(proxy));
check("the adapter exposes the switch to the UI", /bookingStatus\(\)/.test(proxy));
check("the adapter marks the booking simulated", /bookingMode: 'simulated'/.test(proxy));
/* THE ASSERTION THAT MAKES THE ONE ABOVE MEANINGFUL. Two SEED records also carry
 * "bookingMode: 'simulated'", so the positive check alone can pass while the booking
 * path itself wrongly claims a live booking. This negative check closes that: the live
 * path has never been written, so the adapter must contain NO live booking at all.
 * Proved by mutation: changing the booking path to 'live' FAILS this gate. */
check("the adapter never declares a LIVE booking (the live path is not written)", !/bookingMode: 'live'/.test(proxy));
check("the adapter records the booking notice", /bookingNotice: booking\.label/.test(proxy));
check("the adapter labels the sandbox DHL test environment", /'DHL test environment'/.test(proxy));

// (d) fail closed if the switch is on without a written live call
check("the adapter FAILS CLOSED when the switch is on", /DHL_REAL_BOOKING_NOT_IMPLEMENTED/.test(proxy));
check("the fail-closed guard is reached before the record is built", proxy.indexOf("DHL_REAL_BOOKING_NOT_IMPLEMENTED") < proxy.indexOf("const record: BookedDhlShipment = {"));

// the builder is genuinely wired into booking (not merely imported)
check("the adapter composes the real payload via the builder", /this\.buildLivePayload\(/.test(proxy));
check("the composed payload is attached to the booking", /realPayloadPreview: built\.payload/.test(proxy));

// the live call must NOT be present while the account is pending DHL
check("no POST /shipments call is reachable from the adapter", !/mydhlapi\/test\/shipments/.test(proxy));

console.log("");
if (failures === 0) {
  console.log("DHL_BOOKING_SWITCH: PASS \u2014 " + assertions + " assertion(s), 0 failure(s)");
} else {
  console.log("DHL_BOOKING_SWITCH: FAIL \u2014 " + failures + " of " + assertions + " assertion(s) failed");
  process.exit(1);
}
