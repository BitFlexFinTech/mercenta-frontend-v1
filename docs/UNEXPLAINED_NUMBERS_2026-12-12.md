# UNEXPLAINED BUSINESS NUMBERS — THE OWNER'S DECISION, AND WHAT WAS DONE

> Written 2026-12-12, replacing the version that listed the six UNEXPLAINED numbers for
> decision. **The owner has now decided, and every one of the six has a recorded outcome.
> NO business number in `numbers-register.json` carries the status UNEXPLAINED any more.**
>
> The gate `scripts/validate-numbers-register.mjs` still carries the UNEXPLAINED status and the
> rule that an unknown reason is never guessed. It is kept deliberately: the status must remain
> AVAILABLE for a future number nobody can explain, and its rule that an UNEXPLAINED entry may
> not carry an invented reason is still enforced.

## The owner's decision (2026-12-12)

> "Approve all three groups as recommended (replace by engine calculation): 412.8, 8.5 and 2 in
> `dhlApiProxy.ts` become counts and sums of the real ledger; the 5.5% and 7% in `demoStore.ts`
> are removed; the margin in `costSummary.ts` reads from the bridge. The £8.50 flat fee is removed
> unless you find a record that it is a real fee, in which case stop and tell me."

**The search for a record of the £8.50 flat fee was run, and NO record exists.** The only places
the figure appeared were the register entry, this document and the status file — all of them
describing it as unexplained — plus a validation clamp of 500. So the removal went ahead; there
was nothing to stop for.

## What was done, number by number

### Group A — hardcoded money in the server's commission configuration (`server/dhlApiProxy.ts`)

| Was | Now |
|---|---|
| `totalCommissionRevenueGbp: 412.8` — a seeded literal | **REMOVED.** `getCommissionConfig()` computes it as the SUM of the booked shipments' `mercentaCommissionGbp`. With the seeded ledger it is **138.21**, not 412.8. |
| `shipmentsCommissioned: 2` — a seeded literal | **REMOVED.** It is the COUNT of booked shipments carrying a commission — an output of the ledger. |
| `flatFeeGbp: 8.5` — a flat fee with no recorded basis | **REMOVED → 0.** No flat fee has been approved, so none is charged. The field stays editable (0–500) for the day a real fee is agreed. |

The two totals are no longer stored or accumulated: booking a shipment used to add to them. They
are now derived on every read, so the ledger and the total **cannot drift apart**.

### Group B — hand-typed rates producing fake money in the demo ledger (`src/data/demoStore.ts`)

| Was | Now |
|---|---|
| `carrierCost = value * 0.055` (5.5% of the consignment value) | **REMOVED.** The carrier cost is the carrier's invoice cost, computed by the ONE owner of the shipping arithmetic from the negotiated discount. |
| `brandBilled = value * 0.07` (7% of the consignment value) | **REMOVED.** The brand charge is computed by the same owner at the declared **15% Freight Rate** (decision D2) — the rate the 7% contradicted. |

The demo ledger is now **generated**: each seeded consignment is priced from its own purchase
order's declared goods (weight, carton count and volume derived from the demo products' declared
weight, dimensions and case packs), and the ledger row is built from the **accounting bridge's own
three postings**. A Freight Collect consignment (the retail channel arranges carriage) has no
Mercenta freight cost and therefore no ledger row — that is the honest outcome, not a gap.

### Group C — a money figure re-derived in a second place (`src/lib/costs/costSummary.ts`)

The revenue-by-stream summary used to compute `brandBilledPrice − carrierCostPrice` for itself.
It now **reads `mercentaMarginGbp`**, a field copied from the accounting bridge's own revenue
posting when the ledger row is written. One money figure, one author.


## The gate that keeps it fixed

`scripts/validate-shipping-money-ssot.mjs` (discovered automatically by `npm run validate:all`):

- **A. EXECUTED** — the real modules are bundled and run. It proves a consignment becomes a ledger
  row **through the bridge** and reconciles; that the margin is the **declared Freight Rate's**
  arithmetic and NOT 7% or 5.5% of any value; that a carrier the platform is not wired for is
  **refused**; that **every** demo ledger row is **reproduced** by the ONE owner; and that the
  server's commission total and count are the **sum and count of the real ledger**.
- **B. DISCOVERED** — `412.8`, `flatFeeGbp: 8.5`, the 5.5% and 7% seed rates, the removed
  `buildShippingMargin` builder and the seeded count literal appear **nowhere** live.
- **C. DISCOVERED** — the demo seed writes the ONE builder's row and no longer builds its own;
  the summary reads the bridge margin and no longer re-derives it; the server never assigns or
  accumulates a commission total.

**PROVED ABLE TO FAIL, twice, with every file restored byte-identical:**
1. the 7% rate planted back into the demo seed loop → **FAIL (1)**, naming
   `src/data/demoStore.ts`; restored to sha256
   `378e6fcc41d811379f28052140173c703ff91c7006c9d9c544db26ed6295e832`.
2. the seeded total planted back into `getCommissionConfig()` → **FAIL (2)** — the executed probe
   reported *"got 412.8, want 138.21"* — restored to sha256
   `bf4d248fc295c239ed24d1961624feb1593e418cf15a360401156c9a77fa48dd`.

## What is NOT in this list, and why

Everything else in the register is either **EXPLAINED** (a recorded reason and a named decider
exist — for example the 15% Freight Rate, decision D2 of 2026-12-10) or **DEMO_DATA** (a labelled
illustration or a placeholder pending a real commercial figure). Two placeholder groups are worth
the owner's attention even though they are not unexplained, because they drive prices:

1. **The negotiated discounts (40% DHL, 40% FedEx, 25% Palletline)** in
   `src/config/shippingCommercial.ts` are placeholders (`SHIPPING_COMMERCIAL_TERMS.placeholder`
   is `true`). They are marked DEMO_DATA, but they affect the carrier cost a brand's price is
   built from. They should be replaced when the signed carrier contracts are supplied — and the
   owner has approved making them **editable by a Super Admin, with an audit record**.
2. **The simulated rate cards** in `src/lib/shipping/shippingCommercials.ts` (DHL 12.50 base +
   1.85/kg; Palletline 38/pallet + 0.12/kg above 500 kg + 15 booking fee; 8 cartons per pallet).
   These price every demo shipment. They are marked DEMO_DATA, must be labelled as simulated on
   any surface that shows a price, and must be **replaced by the real rate cards** when supplied.
   The owner has decided they stay **non-editable**.
