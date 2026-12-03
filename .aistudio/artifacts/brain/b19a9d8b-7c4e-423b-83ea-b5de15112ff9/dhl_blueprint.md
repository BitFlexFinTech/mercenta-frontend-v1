# MERCENTA PARTNERS LTD — DHL Express (MyDHL+) Logistics Hub Replica & REST API v3.4.1 Blueprint (FINAL REVISED)

**Entity:** MERCENTA PARTNERS LTD (`A1F83G8C2ARO7P` — Amazon UK Marketplace)  
**Scope:** Logistics Hub Integration with Official DHL Express MyDHL REST API (v3.4.1), One-Click DHL Setup Wizard, and 1-Click PO Auto-Calculation & ASN Generation Flow  
**Mode:** READ-ONLY AUDIT & FINAL REVISED BLUEPRINT (Waiting for Final Approval before Code Modification)

---

## 1. Existing Logistics Hub & Theme Audit

### Current Logistics Hub Structure (`OperationsViews.tsx`, `BwsWorkspace.tsx`):
- **ComplianceRegulatoryView:** HMRC AWRS, ABV labelling, 18+ Challenge-25 controls.
- **ImportExciseView:** 3P Wet-bond duty-suspended storage, WePrep duty-paid Ipswich entry, Direct Debit vs. Pro-Forma terms, UKWA Goods-in-Bond insurance.
- **WholesaleDistributionView:** Amazon Vendor Central UK (1P) purchase orders and WePrep dispatch tracking.
- **InventoryFulfilmentView:** On-hand vs. incoming cases across WePrep and wet-bond facilities.

### Design System Compliance:
- **Fonts:** Plus Jakarta Sans (`--font-display`), DM Sans (`--font-sans`), JetBrains Mono (`--font-mono`). BANNED: IBM Plex Sans, Fraunces, IBM Plex Mono, Inter.
- **Colors:** `#FF6A00` (`--mercenta-orange`), `#000000`, `#FFFFFF`, Tailwind zinc scale (`zinc-50` to `zinc-950`). BANNED: ink, brass, stamp, parchment, steel tokens.
- **Corners:** Square/sharp everywhere (`rounded-none` or no rounded classes).
- **Theme:** Light mode default with `.dark` class toggle.

---

## 2. One-Click DHL Business Account Setup Wizard Plan

Integrated directly into the Super Admin Logistics / Settings view, allowing Super Admins to connect their official DHL Express Business account:
- **Form Fields:**
  - 9-digit DHL Express Account Number (e.g., `987654321`)
  - API Key & API Secret (REST v3.4.1 Basic Auth)
  - Environment Selector: **Mock** (`https://api-mock.dhl.com/mydhlapi`), **Sandbox** (`https://express.api.dhl.com/mydhlapi/test`), or **Production** (`https://express.api.dhl.com/mydhlapi`)
- **Storage & Security:** Encrypted at rest in the AES-256-GCM vault (`server/spapiVault.ts`).
- **Connection Test & Shipper Default Pre-Fill:** Clicking **"Test & Activate DHL Connection"** executes a live test against `GET /address-validate` or `GET /rates` and pre-fills MERCENTA PARTNERS LTD shipper defaults:
  - Shipper Name: MERCENTA PARTNERS LTD
  - Address: 128 City Road, London, EC1V 2NX, UK
  - UK VAT: `GB532445309`, EORI: `GB532445309000`, Phone: `+44 20 8058 1441`
  - WePrep 3PL Warehouse Hub (Ipswich Depot)

---

## 3. 1-Click PO Auto-Calculation & ASN Confirmation Workflow (Brand Tenant Experience)

To make shipment creation completely seamless and automated for brand tenants:
1. **PO Selection:** The tenant views their incoming Amazon Vendor Central UK (1P) Purchase Order (PO).
2. **1-Click DHL Action:** The tenant clicks **"Fulfill via DHL Express"** directly on the PO card.
3. **Automated Calculation Modal:** 
   - The system instantly extracts the PO data: units requested, case weight & dimensions, destination Amazon FC code (e.g., `BHX4`), origin warehouse, and HS commodity code.
   - It automatically queries the MyDHL REST API (`GET /rates` and `POST /landed-cost`) behind the scenes.
   - The screen immediately displays a summary preview modal to the tenant showing:
     - **Shipment Weight & Dimensions** (Total kg, volumetric size, box count)
     - **Estimated Shipping Costs** (£)
     - **Customs Duty & Import VAT** (if cross-border)
     - **Transit Days & Delivery Window** matching the PO deadline
4. **Confirmation & Document Generation:** 
   - The tenant reviews the breakdown and clicks **"Confirm & Generate ASN & Waybill"**.
   - This finalizes the booking (`POST /shipments`), generates the official Amazon UK Vendor Central ASN documents, and provides instant printable waybill labels and commercial invoices for the brand.

---

## 4. MyDHL+ Dashboard Replica Screens & Endpoint Mapping (v3.4.1)

We will build a cohesive 5-tab **DHL Express MyDHL+ Logistics Hub** inside operations:

### Screen 1 — Logistics Overview & Active Shipments
- **KPI Cards:** In Transit, Delivered, Pending Pickup, Monthly Freight Spend (£).
- **Endpoint:** `GET /tracking?shipmentTrackingNumber={id}`.
- **Features:** Filterable active shipment table with status badges, weight, pieces, and origin/destination (scoped to tenant POs for brand partners, global for Super Admin).

### Screen 2 — Instant Rate, Transit & Landed Cost Calculator
- **Endpoints:**
  - `GET /rates` (Account shipping rates, transit days, product codes like `P` for Express Worldwide).
  - `POST /landed-cost` (Cross-border UK import duty and VAT estimates using HS commodity codes).
- **Features:** Interactive rate and duty calculator for international supplier shipments into WePrep or Amazon UK FCs.

### Screen 3 — PO-Bound ASN & DHL Label Generator (1-Click Auto-Calculate)
- **Endpoints:**
  - `GET /address-validate` (Postal code and address verification).
  - `POST /shipments` (Book shipment from verified PO, generate waybill, and obtain shipping label).
  - `PATCH /shipments/{id}/add-piece` (Multi-piece carton additions).
  - `POST /invoices/upload-invoice-data` (Paperless Trade commercial invoice upload).
- **Features:** Guided PO-bound ASN builder with automated rate/duty calculation and instant label printing.

### Screen 4 — Pickup Scheduler & Service Point Finder
- **Endpoints:**
  - `POST /pickups` (Book courier pickup).
  - `PATCH /pickups/{id}` / `DELETE /pickups/{id}` (Modify or cancel pickup).
  - `GET /servicepoints` (Find nearby DHL service points).
- **Features:** Pickup date/time picker and service point locator map/list.

### Screen 5 — Shipment Tracking Timeline & ePOD Vault
- **Endpoints:**
  - `GET /shipments/{id}/tracking` (Detailed milestone scan history).
  - `GET /shipments/{id}/proof-of-delivery` (Electronic Proof of Delivery PDF download).
- **Features:** Milestone audit trail and 1-click ePOD download.

---

## 5. Multi-Tenant & Super Admin Scoping
- **Super Admin (`super_admin`):** Full cross-workspace visibility across all MERCENTA shipments, global DHL spend, supplier-to-WePrep inbound freight, and WePrep-to-Amazon UK outbound shipments.
- **Brand-Facing Workspaces (`brand`):** Brand partners see *only* shipments and POs linked to their workspace and owned ASINs. Tenant shipment creation is strictly bound to authorized POs with automated 1-click rate & duty calculation.

---

## 6. Exact File-by-File Modification Plan
1. **`server/dhlApiProxy.ts` (New):** Express proxy and typed client for MyDHL REST API v3.4.1 (Mock/Sandbox/Production, HTTP Basic Auth, rate calculation, PO-bound shipment booking, tracking, pickups, landed cost).
2. **`server/platformState.ts` & `server.ts`:** Add DHL business account configuration, credential storage in AES-256 vault, PO-bound shipment validation, auto-calculation endpoint, and `/api/dhl/*` proxy routes.
3. **`src/next/screens/dhl/` (New Component Directory):**
   - `DhlSetupWizardModal.tsx` (One-click setup and connection test)
   - `DhlOverviewView.tsx` (KPIs & Active Shipments)
   - `DhlCalculatorView.tsx` (Rate, Transit & Landed Cost)
   - `DhlShipmentBuilderView.tsx` (1-Click PO auto-calculation modal & label generator)
   - `DhlPickupsView.tsx` (Pickup scheduler & service points)
   - `DhlTrackingEpodView.tsx` (Tracking timeline & ePOD vault)
4. **`src/components/bws/views/OperationsViews.tsx` (or new Logistics Hub tab):** Integrate the MyDHL+ Hub seamlessly into existing operations.

---
*Waiting for user approval on the final revised blueprint before modifying any code.*
