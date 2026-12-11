# MERCENTA GLOSSARY

> **Status: LIVE — and it is one of the three documents owed to external reviewers**
> (the Platform Overview, the Decisions Log and this Glossary). Installed 2026-12-12.
> Every term here is defined ONCE; where a term names a number or a rule, the
> definition points at its owner file rather than restating a figure, so this page
> cannot drift from the code. Business numbers live in `numbers-register.json`
> (rendered as `docs/NUMBERS_REGISTER.md`).

**How to read this.** Terms are grouped. A term in **bold** is the platform's own
word for a thing. Plain words in brackets explain anything technical the first time
it is used.

---

## 1. The parties and the shape of the business

- **Mercenta** — the intermediary (the middle party). Mercenta holds the retail
  channel's vendor account and operates it on behalf of brands.
- **Brand** — a company whose goods are sold into the retail channel through
  Mercenta. Also called a **partner** and, in the data, a **tenant**.
- **Tenant** — one brand's own walled-off area of the platform. A brand can never
  see another brand's orders, money, documents or messages. This isolation is
  enforced in the code (row-level security) and is not optional.
- **Retail channel** — the marketplace the goods are sold through. The platform is
  built against Amazon's vendor programme, so the channel appears in the code as
  **Vendor Central**, **SP-API** (Amazon's Selling Partner API — the web service the
  platform calls) and **1P** (first-party: the channel buys the goods and resells
  them, as opposed to 3P/marketplace where the seller owns the stock).
- **Proxy / intermediary model** — an incoming order is addressed to Mercenta;
  Mercenta works out which brand it belongs to, routes it into that brand's area,
  and passes the brand's decision back to the channel. The brand never talks to the
  channel directly.
- **RBAC** — role-based access control. Which parts of the platform a person may
  use, decided by their role.

## 2. Orders and money — the two quantities that must not be confused

> **This is the distinction the owner decided on 2026-12-12. Read it carefully: it
> is the most common source of error in this domain.**

- **PO (purchase order)** — the retail channel's order to buy goods. Mercenta
  receives it and routes it to the brand.
- **`poValue` — the PO's NET VALUE.** What the goods are worth (each line's
  quantity × its unit price). This is ONE quantity with ONE name, declared once in
  `src/config/purchaseOrderValue.ts`. Read it, never re-derive it.
- **Brand payout (partner payout value)** — what Mercenta actually pays the brand.
  This is a **DIFFERENT quantity**: the PO's net value **less** the deductions the
  commercial relationship allows.

  > **brand payout = PO net value − (freight/carrier borne by the brand +
  > payment fees + other agreed fees + agreed commission or retention +
  > deductions/chargebacks)**

  A payout is never the same number as the PO's value, and a field named for a
  payout must never be filled with a PO's value (or the other way round). The
  relationship is recorded in `numbers-register.json` → `relationships` and enforced
  by `scripts/validate-po-total-ssot.mjs`.
- **Commission** — Mercenta's fee, under Model A (see below).
- **Commercial model** — which of the two commercial relationships applies to a
  brand. Declared per brand at onboarding and changeable only by a Super Admin, with
  an actor and a reason. Owner: `src/config/commercialModel.ts`.
  - **Model A — commission / agent-style.** Mercenta keeps an agreed commission and
    pays the brand the remainder.
  - **Model B — buy / resell / distribution.** Mercenta buys the goods from the
    brand and resells them into the channel; the brand is paid an agreed acquisition
    share. The difference between the channel's revenue and the acquisition cost is
    the **gross commercial spread** — which is never the net margin, because every
    additional cost is shown separately.
- **Deduction** — money the channel withholds from a payment (a chargeback or a
  claim). Deductions reduce what the brand is paid. Owner: `src/config/deductions.ts`.
- **Reconciliation** — matching money received to the order and invoice it belongs
  to, so the books agree.
- **Payout rail** — the service that actually moves money to a brand.
  **Payoneer is the default; Wise is the secondary.** **Stripe is never a payout
  rail** (it bills the monthly subscription only), and neither is Xero. No payout
  leaves Mercenta without a person approving it.

## 3. Freight and shipping

- **Freight Rate** — the single price a brand pays for carriage, shown as a
  mark-up on what the consignment costs Mercenta. Declared once in
  `src/config/shippingCommercial.ts` (the owner set the default at 15%). Editable by
  a Super Admin, with a reason and an audit record.
- **Carrier cost** (what Mercenta pays the carrier) and **brand charge** (what the
  brand pays Mercenta) are kept separately and are never overwritten into one
  another.
- **International → DHL** (Mercenta's account). **UK domestic → Palletline.**
  A brand cannot choose an arbitrary carrier.
- **Consignment** — one shipment of goods.
- **ASN (Advance Shipping Notice)** — the notice that goods are on their way. The
  channel requires it **before** the goods are received; a missing or late ASN is a
  chargeback trigger.
- **`collect` / `prepaid` (freight terms)** — who arranges carriage. `collect`: the
  channel arranges and pays the carrier (the PO carries a **ship window**).
  `prepaid`: the vendor arranges the carrier (the PO carries a **delivery window**).

## 4. Tax and customs

- **VAT** — Value Added Tax. The platform always states net, VAT and gross
  together, so a gross figure can never be shown without its VAT. Owner:
  `src/config/vat.ts`.
- **PVA (Postponed VAT Accounting)** — a UK scheme that lets an importer account for
  import VAT on its VAT return instead of paying it at the border. Reduces cash tied
  up at customs.
- **DDP (Delivered Duty Paid)** — an Incoterm (a standard international trade term)
  meaning the seller pays the duty; Mercenta is the importer of record and recovers
  the duty from the brand.
- **EORI** — an Economic Operators Registration and Identification number: the
  customs identity used to move goods across a border.
- **Import duty** — a tax on imported goods, set by the goods' **commodity (HS)
  code**. The platform looks the rate up from the UK Global Tariff; it never invents
  a flat rate, and an unclassified consignment is reported as unclassified rather
  than filled in.
- **HMRC MTD** — the UK tax authority's Making Tax Digital programme (the platform
  can file VAT returns through it).

## 5. Technical terms used in this project's reports

- **SSOT (single source of truth)** — one place that owns a fact, so two copies
  cannot disagree.
- **Gate / validator** — a script that fails the build if something is wrong.
  `npm run validate:all` runs every one of them.
- **Repository (repo)** — a project folder tracked by Git (the version-control
  system that records every change).
- **Commit** — a saved checkpoint of the project's files; **push** sends it to the
  remote copy (GitHub).
- **Migration** — a scripted change to the database's structure.
- **Simulation mode** — the platform runs a realistic imitation of an external
  service (a carrier, a payment provider, AI) with **no live call**, clearly
  labelled as simulated. Live credentials turn the same code paths on; nothing needs
  to be rebuilt.
- **Protected path** — a file or folder that must not be changed without the owner's
  explicit authorisation.

---

## 9. Freight, service types and the retail channel's paperwork

- **FTL** — *Full Truck Load*: a whole trailer is dedicated to one consignment. Not
  restricted to Amazon sites. (Owner instruction 2026-12-12; declared once in
  `src/config/amazonFreight.ts`.)
- **LTL** — *Less Than Truck Load*: a part load, sharing a trailer. **Inbound to
  Amazon fulfilment centres ONLY** — that restriction is the reason the two service
  types are not interchangeable, and it is enforced in code, not by convention.
- **FC** — *Fulfilment Centre*: an Amazon warehouse that receives inbound stock. In
  the platform's code an FC destination is `amazon_fulfilment_centre`; **LTL may
  deliver there and nowhere else**, while **FTL** may go anywhere.
- **ASN** — *Advance Shipping Notice*: the notice a supplier sends the retail channel
  **before** goods arrive, telling it what is coming, on which consignment and in what
  quantity. It is a **prerequisite** of a compliant inbound delivery, and it is the
  document that needs the carrier's **account number** — which is why Amazon Freight's
  account number is required before an Amazon Freight ASN can be produced. (See the
  platform's ASN-before-receipt rule.)
- **Freight Rate** — Mercenta's all-in price to a brand for carriage: the ONE price the
  brand pays, with the carrier's cost and Mercenta's mark-up **never** shown to it. Its
  owner is `src/config/shippingCommercial.ts` and it is editable by a Super Admin.

---

*If a term is missing, or a definition disagrees with the code, the code and its
owner file win and this page is corrected — never the reverse.*

