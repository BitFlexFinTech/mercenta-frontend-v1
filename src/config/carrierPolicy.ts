/**
 * §P0 (2026-12-10) — THE ONE OWNER OF CARRIER POLICY.
 *
 * WHICH CARRIERS MERCENTA OPERATES, which are DORMANT, and which are WIRED BUT
 * DISABLED. Before this file "which carriers are active" was answerable only by
 * reading three places at once (`CarrierId` in `src/types.ts`,
 * `MERCENTA_CARRIER_ACCOUNTS` / `MERCENTA_CARRIER_LABELS` in
 * `src/config/shipping.ts`, and the hardcoded labels inside UI components), so a
 * carrier the platform does not operate could still be presented as selectable.
 *
 * ── OWNER INSTRUCTION (2026-12-10) — RECORDED VERBATIM ──────────────────────
 * This SUPERSEDES the 2026-12-08 decision (§P9, programme decision 1) which
 * retired FedEx, AND SUPERSEDES the 2026-12-06 directive (Palletline STAYS).
 *
 *   "DHL stays live. Add FedEx wiring now (adapter, card, label, capability
 *    tables, carrier filter entry), shown greyed out and disabled until a FedEx
 *    key is entered in Super Admin, then it activates automatically. Update every
 *    place that retired FedEx (rules, types, docs, the test pinning the refusal)
 *    in the same change and record that this supersedes the earlier decision.
 *    Remove Palletline from the active carrier list and carrier filter for now
 *    because the carrier has not responded. Do not delete its code or card; keep
 *    it dormant, and record my instruction as superseding the 2026-12-06
 *    directive."
 *
 * THE THREE STATES — never collapsed:
 *   · `active`  — Mercenta holds the account; the carrier IS selectable.
 *   · `dormant` — the code and the card are KEPT, out of the active list and
 *                 the filter. NOT selectable. NOT deleted.
 *   · `pending` — the wiring and the card exist; the carrier is greyed out and
 *                 DISABLED until its credential is entered in Super Admin, then
 *                 it activates by itself with NO code change.
 */

/** The carriers this policy knows. Pinned equal to CarrierId (src/types.ts). */
export type PolicyCarrierId = "dhl" | "fedex" | "palletline" | "amazon_freight";

export type CarrierPolicyState = "active" | "dormant" | "pending";

export interface CarrierPolicyEntry {
  id: PolicyCarrierId;
  state: CarrierPolicyState;
  /** The declared label shown to an operator. Never a hardcoded UI string. */
  label: string;
  /** The server-side Vault secret NAMES that activate this carrier. */
  credentialSecretNames: readonly string[];
  /** Why the carrier is in this state — so no surface invents its own reason. */
  reason: string;
}

export const CARRIER_POLICY: readonly CarrierPolicyEntry[] = [
  {
    id: "dhl",
    state: "active",
    label: "DHL Express",
    credentialSecretNames: ["DHL_API_KEY", "DHL_API_SECRET", "DHL_ACCOUNT_NUMBER"],
    reason:
      "Mercenta holds a DHL UK account and the credential is present, so DHL is selectable. §P0 (2026-12-10) owner instruction: DHL stays live.",
  },
  {
    id: "fedex",
    state: "pending",
    label: "FedEx",
    credentialSecretNames: ["FEDEX_CLIENT_ID", "FEDEX_CLIENT_SECRET", "FEDEX_ACCOUNT_NUMBER"],
    reason:
      "Wired now and shown GREYED OUT and DISABLED until a FedEx key is entered in Super Admin, then it activates automatically with no code change. §P0 (2026-12-10) owner instruction, which SUPERSEDES the §P9 (2026-12-08) decision that retired FedEx.",
  },
  {
    id: "palletline",
    state: "dormant",
    label: "Palletline",
    credentialSecretNames: ["PALLETLINE_API_KEY"],
    reason:
      "Dormant: removed from the ACTIVE carrier list and the carrier filter because the carrier has not responded. The code and the card are KEPT — not deleted. §P0 (2026-12-10) owner instruction, which SUPERSEDES the 2026-12-06 directive that required Palletline to stay on the active list.",
  },
  {
    id: "amazon_freight",
    state: "pending",
    label: "Amazon Freight",
    credentialSecretNames: [
      "AMAZON_FREIGHT_CLIENT_ID",
      "AMAZON_FREIGHT_CLIENT_SECRET",
      "AMAZON_FREIGHT_ACCOUNT_NUMBER",
    ],
    reason:
      "PENDING, AWAITING API ACCESS AND ACCOUNT VERIFICATION. Amazon Freight approved Mercenta's account (credit approval, 2026-12-11), but API/EDI access is NOT confirmed and account verification is being arranged, so the carrier is shown GREYED OUT and DISABLED in the carrier filter and NOTHING is called. It activates when Amazon confirms access and the credential is entered in Super Admin — with NO code change. Owner instruction 2026-12-12.",
  },
] as const;

/** The carriers a caller may SELECT. Dormant and pending carriers are excluded. */
export const ACTIVE_CARRIER_IDS: readonly PolicyCarrierId[] = CARRIER_POLICY.filter(
  (c) => c.state === "active"
).map((c) => c.id);

/** Every carrier that must still be WIRED (adapter, card, labels kept). */
export const WIRED_CARRIER_IDS: readonly PolicyCarrierId[] = CARRIER_POLICY.map((c) => c.id);

/** Carrier ids that are dormant — code and card kept, but not selectable. */
export const DORMANT_CARRIER_IDS: readonly PolicyCarrierId[] = CARRIER_POLICY.filter(
  (c) => c.state === "dormant"
).map((c) => c.id);

export function carrierPolicyFor(id: string): CarrierPolicyEntry | undefined {
  return CARRIER_POLICY.find((c) => c.id === id);
}

/** TRUE only for an active carrier — the ONE answer to may this be booked. */
export function isCarrierActive(id: string): boolean {
  return carrierPolicyFor(id)?.state === "active";
}

/**
 * The carrier filter offered in the booking step. DHL is selectable; FedEx
 * appears GREYED OUT (pending) so the option is visible but unchoosable;
 * Palletline is absent (dormant).
 */
export interface CarrierFilterOption {
  id: PolicyCarrierId;
  label: string;
  state: CarrierPolicyState;
  disabled: boolean;
}

export const CARRIER_FILTER_OPTIONS: readonly CarrierFilterOption[] = CARRIER_POLICY.filter(
  (c) => c.state !== "dormant"
).map((c) => ({ id: c.id, label: c.label, state: c.state, disabled: c.state !== "active" }));

/**
 * THE LANE EACH CARRIER OPERATES — declared ONCE, here, beside the carrier policy.
 *
 * REPOINTED (2026-12-12): `src/lib/shipping/shippingCommercials.ts → laneForCarrier` held a hardcoded
 * `carrier === 'palletline' ? 'uk_domestic' : 'international'`, so adding Amazon Freight — UK ROAD
 * FREIGHT — would have put it on the INTERNATIONAL lane and priced it against the wrong commercial
 * terms. The mapping now lives beside the ONE owner of which carriers Mercenta operates, and that
 * function delegates here. The type is `Record<PolicyCarrierId, …>`, so adding a carrier to the policy
 * FORCES a lane to be declared for it: the compiler will not let the gap exist.
 */
export const CARRIER_LANES: Record<PolicyCarrierId, "international" | "uk_domestic"> = {
  dhl: "international",
  fedex: "international",
  palletline: "uk_domestic",
  /* UK road freight, FTL and LTL — the SAME lane as Palletline, which is why the old hardcoded
     check would have got it wrong. */
  amazon_freight: "uk_domestic",
};

/** The lane for a carrier id, or `undefined` for an id this policy does not know. */
export function laneForCarrierId(id: string): "international" | "uk_domestic" | undefined {
  return CARRIER_LANES[id as PolicyCarrierId];
}
