# MERCENTA PARTNERS LTD — Amazon SP-API & Ads UK Endpoint-to-UI Audit & Modification Blueprint

**Entity:** MERCENTA PARTNERS LTD (`A1F83G8C2ARO7P` — Amazon UK Marketplace)  
**Scope:** Super Admin Global Control Centre & Cross-Vertical Workspaces vs. Isolated Brand Partner Portals  
**Mode:** READ-ONLY AUDIT & BLUEPRINT (Waiting for User Approval before Code Modification)

---

## 1. Existing Codebase & Feature Inventory (What Already Works — Do Not Duplicate)

We have successfully built and verified a robust Express proxy (`server.ts`), cryptographic AES-256-GCM vault (`server/spapiVault.ts`), auth & tenant pinning middleware (`server/authMiddleware.ts`), canonical multi-vertical state store (`server/platformState.ts`), and unified UI components (`UnifiedCommandCenter.tsx`, `SpapiDppGovernanceScreen.tsx`, `UnifiedWorkflowsPanel.tsx`, `BwsPartnerPortal.tsx`, `TalentPartnerPortal.tsx`).

### Core Existing Components & Files:
- **Backend Infrastructure:**
  - `server.ts`: Express server handling `/api/health`, `/api/auth/{session,logout}`, `/api/admin/*`, `/api/admin/spapi/*`, `/api/partner/*`, `/api/spapi/*`.
  - `server/authMiddleware.ts`: HMAC-SHA256 Bearer tokens, `super_admin` vs `brand` RBAC, `resolvePinnedTenant`, and cross-tenant `403 CROSS_TENANT_BLOCKED`.
  - `server/platformState.ts`: Canonical records for Core, BWS, and Talent tenants, POs, remittances, live chat, support tickets, and 30-day PII auto-purge daemon.
  - `server/spapiVault.ts`: AES-256-GCM envelope encryption, versioned key rotation, and log scrubbing.
- **Frontend Workspaces & Unified Screens:**
  - `src/components/auth/Login.tsx`: Workspace-scoped login with 1-click demo brand & partner tenant login buttons.
  - `src/next/screens/unified/UnifiedCommandCenter.tsx`: Global multi-vertical admin dashboard with vertical filters and KPIs.
  - `src/next/screens/unified/SpapiDppGovernanceScreen.tsx`: SP-API compliance console tracking audit logs, key rotation, PII purge sweep, and 24h incident drills.
  - `src/next/screens/unified/UnifiedWorkflowsPanel.tsx`: Consolidated onboarding, helpdesk, live chat, ads compliance, and PO/payout ops.
  - `src/next/screens/unified/BwsPartnerPortal.tsx`: Strictly pinned BWS Partner view (The GlenAllachie, Chopin Vodka, Kanonkop).
  - `src/next/screens/unified/TalentPartnerPortal.tsx`: Strictly pinned Talent Partner view (iShowSpeed, Scarlett Johansson, Reese Witherspoon).
  - `src/components/layout/Sidebar.tsx` & `TopBar.tsx`: Shell with square corners, zinc scale, `#FF6A00` accents, light/dark toggle, and return-to-core navigation.

---

## 2. Super Admin Dashboard & Cross-Workspace Audit (Keep vs. Modify vs. Remove)

The **Super Admin Dashboard** provides global oversight across all three operating verticals (`core`, `bws`, `talent_commerce`), all configured Vendor Codes, and system-wide SP-API / Ads integration health.

| Screen / Widget / Metric | Real SP-API / Ads Endpoint Mapping | Audit Classification | Action / Modification Plan |
| :--- | :--- | :--- | :--- |
| **Global Tenants Matrix & Vertical Switcher** | Internal canonical store (`platformState.ts`) mapped across all registered Vendor Codes | **KEEP** | Retain; add Live vs. Demo mode toggle indicator per vendor code. |
| **Global POs & Remittance Overview** | `POST /vendor/orders/v1/purchaseOrders` & `GET /vendor/finances/v1/invoices` | **KEEP** | Ensure all configured vendor codes are aggregated. In **Demo Mode**, render seeded UK 1P POs; in **Live Mode**, proxy live SP-API `getPurchaseOrders`. |
| **Net Pure Product Margin (Net PPM)** | `GET_VENDOR_NET_PURE_PRODUCT_MARGIN_REPORT` | **KEEP** *(Super Admin Only)* | **Strictly block** from all brand-facing workspaces. Expose in Super Admin financial overview. |
| **Unmapped ASIN Alerts** | SP-API Catalog Items / Inventory matching against Brand SKUs | **MODIFY** | Connect to automated ASIN matching scan across catalog expansion tables. |
| **LWA OAuth & SP-API / Ads Status** | LWA Token Exchange (`https://api.amazon.com/auth/o2/token`) | **MODIFY** | Enhance Super Admin Settings with **Live vs. Demo Mode toggle**, storing encrypted LWA Client ID, Client Secret, and Refresh Token in AES-256 vault. |

---

## 3. Brand-Facing Dashboards Audit Across All Workspaces (Keep vs. Modify vs. Remove)

Brand partners must see **only** their authorized ASINs and non-PII Vendor Central data. Internal margins (Net PPM, reseller spread) are strictly hidden.

| Screen / Widget / Metric | Real SP-API / Ads Endpoint Mapping | Audit Classification | Action / Modification Plan |
| :--- | :--- | :--- | :--- |
| **ASIN-Scoped PO & Inventory View** | `GET /vendor/orders/v1/purchaseOrders` (filtered by brand `tenantId`) | **KEEP** | Enforce server-side `resolvePinnedTenant` so brand users only receive their assigned ASIN POs. |
| **Shipped Units & Revenue (Sell-Out)** | `GET_VENDOR_SALES_REPORT` (ASIN filtered) | **KEEP** | Display units shipped, ordered revenue, and COGS without internal gross spread margins. |
| **Traffic & Glance Views** | `GET_VENDOR_TRAFFIC_REPORT` (ASIN filtered) | **KEEP** | Display Glance Views, Conversion Rate, and Buy Box % for brand's catalog. |
| **Demand Forecasts** | `GET_VENDOR_FORECASTING_REPORT` (Mean, P70, P80, P90) | **KEEP** | Display weekly unit demand forecasts to assist vendor supply planning. |
| **Amazon Ads UK Metrics (SP/SB/SD)** | Sponsored Products / Brands / Display campaign reports | **MODIFY** | Standardize ad metrics across BWS and Talent partner portals: Ad Spend, Impressions, Clicks, CTR, CPC, Attributed Sales, ACOS, ROAS, NTB orders, and calculated TACoS. |
| **Net PPM & Internal Resale Margins** | `GET_VENDOR_NET_PURE_PRODUCT_MARGIN_REPORT` | **REMOVE / REPLACE** | **Strictly blocked** from all brand partner portals (HTTP 403 or omitted from payload). |
| **Customer Buyer PII (Names/Emails/Addresses)** | Section 2 PII data | **REMOVE / REPLACE** | Never exposed to external partners. Auto-purged after 30 days. |

---

## 4. Missing Real-Endpoint Screens to Add (Super Admin vs. Brand-Facing)

To achieve complete alignment with official Amazon Vendor Central 1P and Ads UK APIs without duplication, we will add/refine the following focused views:

1. **Super Admin Integration & Mode Switcher Console (`/admin/settings/integrations`):**
   - Live vs. Demo Mode global toggle.
   - Credentials input for LWA OAuth 2.0 (Vendor Central UK) and Amazon Ads UK API (Client ID, Client Secret, Refresh Token, AWS Region `eu-west-1`).
   - Connection health test runner hitting `/api/admin/spapi/test-connection`.
2. **Brand-Facing Ads Performance & TACoS Tab (`/partner/ads`):**
   - Dedicated Sponsored Products / Brands / Display metrics view showing ACOS, ROAS, and TACoS (Ad Spend ÷ Shipped Revenue) for brand partners.

---

## 5. SP-API Compliance & Multi-Tenant Isolation Audit

- **Server-Side ASIN Isolation:** Enforced via `server/authMiddleware.ts` (`resolvePinnedTenant`) and `platformState.ts`. Any brand token querying unauthorized ASINs or sibling tenants receives `HTTP 403 CROSS_TENANT_BLOCKED`.
- **RBAC Role Separation:** `super_admin` has full cross-vertical visibility and governance access; `brand` is strictly restricted to their own tenant ID.
- **AES-256-GCM Secret Custody:** All API keys and LWA refresh tokens are encrypted at rest via `server/spapiVault.ts`.
- **Data Retention & PII Purge:** Automated 15-minute background daemon (`purgeExpiredPii`) and manual Super Admin purge triggers delete PII past the 30-day post-delivery limit.
- **Audit Logging:** Every auth event, key rotation, configuration change, and security drill is recorded in an immutable SHA-256 hash-chained ledger.

---

## 6. One-Click Super Admin Setup Wizards Plan (Extending Existing Settings)

We will integrate the Setup Wizards into the Super Admin Settings without creating duplicate screens:
- **Step 1: One-Click Connect Vendor Central UK:** Input LWA credentials, select Demo vs. Live mode, and execute sandbox/live connection test across configured vendor codes (`THE-GLENALLACHIE-UK`, `CHOPIN-UK`, `KANONKOP-UK`, `SPEED-STORE-UK`, etc.).
- **Step 2: One-Click Connect Amazon Ads UK:** Configure Amazon Ads LWA OAuth for Sponsored Products / Brands / Display reporting.
- **Step 3: One-Click Workspace ASIN Assignment & Brand Consent Logger:** Verify ASIN mapping and record brand consent.
- **Step 4: One-Click Data Retention Enforcer & SP-API Compliance Health Check:** Run automated compliance health checks and verify the 30-day PII purge daemon status.

---

## 7. Exact File-by-File Modification Blueprint & Regression Safeguards

When approved, we will perform the following surgical edits:
1. **`server/platformState.ts` & `server.ts`:**
   - Add platform mode setting (`demo` vs `live`) and connection test endpoints (`/api/admin/spapi/test-connection`).
   - Ensure demo data is returned when mode is `demo`, and live SP-API / Ads proxy calls are initiated when mode is `live` with valid credentials.
2. **`src/next/screens/unified/SpapiDppGovernanceScreen.tsx` or Settings View:**
   - Add the 4-step Super Admin Setup Wizard for Live/Demo mode switching, LWA credential configuration, and connection testing.
3. **`src/next/screens/unified/BwsPartnerPortal.tsx` & `TalentPartnerPortal.tsx`:**
   - Refine metrics to strictly map to real Vendor Central 1P and Amazon Ads UK schema (ACOS, ROAS, TACoS, Forecasts, POs) while maintaining zero PII exposure and zero internal margin leakage.
4. **Regression Safeguards:**
   - Zero files deleted.
   - Existing working routes, authentication flows, and component hierarchies preserved.
   - Co-execution of `compile_applet` and `lint_applet` after edits.

---
*Waiting for user approval before modifying any code.*
