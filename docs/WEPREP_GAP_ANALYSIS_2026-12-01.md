# WEPREP FULFILMENT PROGRAMME — GAP ANALYSIS (2026-12-01)

> Owner directive 2026-12-01: *"MERCENTA PLATFORM — FULFILMENT, LOGISTICS, WEPREP
> PRICING, VENDOR COMPLIANCE & BRAND ACCOUNTABILITY"* — **an extension of the
> existing platform, not a new build. Inspect first, identify actual gaps, reuse
> existing functionality, implement only what is necessary, preserve everything
> that already works.** This document is the mandatory audit-first deliverable:
> what exists, what is incomplete, what is missing, what needs verification —
> then the implementation plan (verified gaps only).
>
> Implementation target: THIS store (`mercenta-frontend-v1`), where the platform
> lives after the split. The audit reads the actual code (files named below).

## 1. What already exists and works (REUSE — do not rebuild)

| Area | Owner | Status |
|---|---|---|
| 3PL partner concept (declared partner, escalation engine, mock-first seam) | `src/config/fulfillment.ts`, `src/lib/fulfillment/{client,mockClient,escalation,supplyRoute,transform,index}.ts` | **EXISTS — the declared partner is "Delta Fulfillment" and must become WePrep** |
| Fulfilment-track selection in onboarding | `src/config/fulfillmentTrack.ts`, `OnboardingWizard` step 4 (Brand-direct supply / Financed) | EXISTS — maps onto the two arrangements (brand-managed ≈ Brand-direct supply; Mercenta-managed ≈ Financed) but the labels/terminology and the cost disclosure must follow the directive |
| Brand inbound-shipments/freight workspace | `src/components/brand/LogisticsHub.tsx` (1,750 lines) | EXISTS — the surface the receiving workflow extends |
| ASN / pallet / appointment / carrier-selection libs | `src/lib/shipping/{asnBeforeReceipt,asnPallets,channelShipmentOperations,collectChain,carrierRouting,deliveryAppointment,shippingCalculator,providerConfiguration,routingReadiness,consolidation,carrierEligibility}.ts` | EXISTS |
| Deductions ledger + category taxonomy + dispute window + restock target | `src/config/deductions.ts`, `src/types.ts §19.1`, `src/components/brand/DeductionsLedger.tsx` | EXISTS — Mercenta's working taxonomy, attributed honestly (never presented as channel codes) |
| Compliance document gate | `src/lib/compliance.ts` (477 lines), `ComplianceHub.tsx` | EXISTS — the hard gate |
| Freight-term vocabulary (collect/WePay vs prepaid/TheyPay) | `src/types.ts §Freight term`, `src/config/shipping.ts` (`AMAZON_PARTNERED_CARRIER`) | EXISTS — directive: prepaid (TheyPay) default, Collect/WePay gated |
| Carrier routing + commercial terms | `src/config/shipping.ts` (`SHIPPING_CARRIER_ROUTING`, `SHIPPING_COMMERCIAL_TERMS`) | EXISTS |
| Audit trail + RBAC | the audit system, the role model | EXISTS — reused, never rebuilt |
| Warehouse lib | `src/lib/warehouse/returnsTracking.ts` | EXISTS (returns only) |

## 2. What exists but is INCOMPLETE

1. **The 3PL partner is Delta Fulfillment, not WePrep.** `src/config/fulfillment.ts`
   declares `delta_fulfillment` (2026-10-04 directive). The owner's 2026-12-01
   directive names **WePrep (We Prep E-commerce Logistics and Fulfilment Ltd)** —
   the newest instruction wins. The rename touches the config, the integrations
   registry/types, the escalation/supply-route/transform/client/mock layers, the
   admin logistics surface, the e2e spec, the gates
   (`validate-supply-route-logistics`, `validate-mock-providers`,
   `verify-live-demo`) and the state docs.
2. **Onboarding fulfilment selection** — the existing "Fulfillment Track" step
   (Brand-direct supply / Financed) is close but is NOT the directive's two
   arrangements with WePrep cost disclosure, selection-date + acknowledgement
   recording, and admin enable/disable/change with audit.
3. **Inbound receiving** — `LogisticsHub` shows inbound shipments, but there is no
   WePrep goods-receiving report flow (actual quantities, shortages/overages,
   damage, pallet condition, timestamps, photos, docs), no receiving statuses
   (awaiting arrival → received → awaiting verification → discrepancy → brand
   response → accepted / partially accepted / rejected → approved for onward
   dispatch), and no dispatch-authorisation gate.
4. **Chargeback/deduction attribution** — the `Deduction` model has
   type/amount/status/dispute but NOT the directive's incident fields (original
   Amazon chargeback, supporting docs, responsible party + reason, amounts
   attributable to brand vs Mercenta/provider, dispute status) nor the
   approval-before-recovery + recovered status + itemised PO-linked deductions.
5. **Amazon Vendor Central compliance communication** — product-specific
   preparation, pallet config, labelling, documentation, ASN, appointment and
   freight instructions exist as scattered libs; there is no per-shipment-type
   checklist surfaced in the fulfilment flow, and no gating of Collect/WePay
   (prepaid/TheyPay is the default).
6. **Responsibility allocation** — no per-incident allocation model (brand vs
   WePrep vs Mercenta) with the rule that a chargeback is never automatically the
   brand's.

## 3. What is MISSING

1. **WePrep receiving report upload/data-entry** — NO automated WePrep
   integration exists anywhere (a repo-wide search for `weprep` finds only
   archived research data). Per the directive: do NOT invent an API; provide a
   manual report upload/data-entry mechanism so Mercenta records WePrep's actual
   findings. (An API, if WePrep ever exposes one, plugs into the same seam.)
2. **WePrep pricing structure** — no rate card, no charge lines (receiving,
   pallet handling, storage, pick/pack, outbound, shipping, exceptional), no
   admin-maintained rates with history + effective dates, no estimated-vs-actual
   reconciliation, no cost disclosure in onboarding.
3. **The two fulfilment arrangements as an explicit, audited onboarding choice**
   with cost disclosure, selection recording, admin control, and versioned
   acknowledgements.
4. **Brand disclosures/acknowledgements** specific to the selected arrangement
   (WePrep costs, direct-logistics costs, VC requirements, chargeback
   consequences, deduction terms), recorded with identity/representative/date/
   policy version/cost version.
5. **Chargeback incident categories + consequences** per the directive's list
   (Not On Time, Not Filled, down-confirmed, short shipments, prep failures,
   pallet/labelling/doc/ASN failures, missed appointments, no-shows, rejected
   deliveries, damaged goods) with verification status on any rate shown.
6. **Deduction-from-brand-payments workflow** — itemised deductions linked to
   brand + PO, recording the original chargeback and recovered amount, approval
   before recovery, disputed/pending/approved/recovered statuses, full audit
   trail; never automatic, never unverified.
7. **WePrep-specific admin controls + reporting** (maintain prices, review
   receiving, approve dispatch, incidents, responsibility, deductions; reports
   for fulfilment costs, warehouse discrepancies, compliance incidents, supplier
   deductions).

## 4. Integrations / commercial information needing VERIFICATION

- **WePrep API/portal/reporting mechanism** — none found in the repo. If WePrep
  offers API/portal/email reports, record the documented mechanism and build the
  adapter behind the existing mock-first seam; otherwise the manual upload/
  data-entry mechanism is the implementation.
- **Actual WePrep rate card / commercial agreement** — **SUPPLIED by Mercenta on
  2026-12-01 and NOW IN THE REPOSITORY.** The signed SLA ("Mercenta Partners
  2026 3PL Rate Card") is held at
  `docs/company-documents/Mercenta Partners Ltd SLA.pdf`, and every real figure
  is transcribed into the ONE pricing owner `src/config/weprepRateCard.ts`
  (citation: the SLA document, §8 Agreed Pricing). W-4 therefore builds with
  REAL rates — no invented figure, and a POA ("price on application") line is
  never shown as a number. The pricing STRUCTURE was built before the card
  arrived with the "awaiting WePrep rate card" state; that state is now
  retired and gated by an absence guard (never weakened).
- **Freight terms** — Mercenta's arrangement is Prepaid (TheyPay). Collect/WePay
  is exposed ONLY when Amazon confirms availability AND an admin enables it.

## 5. Implementation plan (verified gaps only, in order)

| Slice | Work | Acceptance |
|---|---|---|
| **W-1** (this session) | WePrep becomes the declared 3PL partner (rename + capability/activation text per the directive's service list) | platform store typecheck 0 · build ok · corpus 219/0 · supply-route gate repointed and passing · demo redeployed + live-verified |
| **W-2** | The two fulfilment arrangements in onboarding (Mercenta-managed via WePrep vs brand-managed direct-to-Amazon), with cost disclosure, selection recording + audit, admin enable/disable/change | brand can select either arrangement; the choice is recorded + audited; admin can change it |
| **W-3** (2026-12-01, built in the platform store — §W-3 session) | Inbound receiving workflow: expected shipment → WePrep receiving report (upload/data-entry) → statuses → Mercenta review → dispatch authorisation gate | a shipment cannot be approved for onward dispatch until verification/discrepancy resolution or an authorised exception |
| **W-4** (2026-12-01, rate card supplied) | WePrep pricing structure: charge lines, admin maintenance with history + effective dates, estimated-vs-actual reconciliation, onboarding disclosure (real rates from the supplied "Mercenta Partners 2026 3PL Rate Card" — `src/config/weprepRateCard.ts`; no invented figure) | admin can maintain rates without code; the rate applicable at shipment time is identifiable; estimates are never presented as confirmed |
| **W-5** | Responsibility allocation + chargeback incident model (categories, consequences, verification status, attribution, dispute) | every incident records responsible party + reason + evidence; no automatic brand chargeback |
| **W-6** | Deduction-from-brand-payments: itemised, PO-linked, approval-before-recovery, disputed/pending/approved/recovered, audit trail | a deduction cannot recover money without explicit approval |
| **W-7** | Brand disclosures/acknowledgements with versioning | onboarding cannot complete without the arrangement's disclosures acknowledged |
| **W-8** | Admin controls + reporting (prices, receiving, dispatch, incidents, deductions; fulfilment-cost/discrepancy/incident/deduction reports) | the admin surfaces + reports exist and render |

Each slice ends: typecheck · build · corpus · targeted browser proof · commit ·
push · demo redeploy (the demo always carries the latest VERIFIED version).

