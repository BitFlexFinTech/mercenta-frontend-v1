# MERCENTA PARTNERS LTD — Amazon SP-API Security & Data Protection Policy (DPP / AUP)

**Document Owner:** Information Security & Platform Architecture (`MERCENTA PARTNERS LTD`)  
**Primary Marketplace:** Amazon UK (`A1F83G8C2ARO7P`) · EU Endpoint (`https://sellingpartnerapi-eu.amazon.com`)  
**Scope:** Unified Super Admin Console, Core Wholesale Portal, BWS Intelligence Partner Portal, Talent Commerce Partner Portal, and Express `/api/*` SP-API Gateway (`server.ts`)

---

## 1. Executive Summary & Architectural Boundary

Mercenta operates an Amazon 1P Vendor Central and hybrid brand-partnership platform across three commercial verticals (**Core Wholesale**, **BWS Intelligence**, and **Talent Commerce**) managed under a **Unified Super Admin** control plane with strictly isolated **External Brand Partner Portals**.

All communication with Amazon Selling Partner API (SP-API) and all tenant-scoped data filtering are enforced strictly on the Express server (`server.ts`, `server/authMiddleware.ts`, `server/platformState.ts`, `server/spapiVault.ts`). Browser clients authenticate exclusively with HMAC-SHA256 Bearer session tokens stored in runtime memory (`activeBearerToken`), never in `localStorage` or `sessionStorage`.

---

## 2. Amazon Data Protection Policy (DPP) — Section 1 Controls (General Security)

### 2.1 Transport Security & Credential Custody
- **TLS Enforcement:** Outbound calls from `server.ts` to Amazon LWA (`api.amazon.com`) and SP-API EU (`sellingpartnerapi-eu.amazon.com`) enforce HTTPS / TLS 1.2+.
- **Encryption at Rest (`server/spapiVault.ts`):** LWA refresh tokens, SP-API access tokens, and any Restricted Data Token (RDT) metadata are sealed with authenticated **AES-256-GCM** (256-bit key, unique 12-byte CSPRNG IV per envelope, 16-byte authentication tag).
- **Zero Client Secret Exposure:** `SPAPI_CLIENT_ID`, `SPAPI_CLIENT_SECRET`, `SPAPI_REFRESH_TOKEN`, `SPAPI_KMS_MASTER_KEY`, and `SESSION_HMAC_SECRET` live exclusively in server-side `process.env` and are never exposed via `VITE_*` variables or bundled into the frontend.
- **Key Rotation:** Versioned key rotation (`rotateMasterKey`) is executable from the Unified Super Admin Governance Console (`/api/admin/spapi/rotate-key`) and recorded as an immutable audit event.

### 2.2 Least-Privilege RBAC & Strict Cross-Tenant ASIN Isolation
- **Server-Pinned Tenant Context (`resolvePinnedTenant`):** For `brand` sessions, the Express gateway resolves `tenantId` solely from the signed Bearer token (`session.tenantId`), ignoring conflicting client query parameters or payloads.
- **HTTP 403 Enforcement:** Any partner attempt to query, mutate, acknowledge POs, or view SKUs/payouts belonging to another tenant returns `HTTP 403 { code: 'CROSS_TENANT_BLOCKED' }` and emits a security audit event (`CROSS_TENANT_ACCESS_BLOCKED`).
- **Role Hierarchy:**
  - `super_admin` (`MERCENTA PARTNERS LTD` operators): Access to unified cross-vertical operations, SP-API governance controls, Model B margin visibility, and direct navigation into BWS/Talent Ops studios with one-click return to Core Super Admin.
  - `brand` (External Brand / BWS / Talent Partners): Strictly isolated to their single tenant's SKUs/ASINs, non-PII Vendor Central POs, campaign approvals, support cases, live partner chat, and payout statements.

### 2.3 Security Monitoring & 24-Hour Incident Notification SLA
- **Hash-Chained Audit Ledger:** Every authentication event, PO acknowledgement, cross-tenant block, key rotation, user access revocation, and PII purge sweep is appended to a SHA-256 hash-chained audit ledger (`previousHash -> hash`) inspected via `/api/admin/spapi/audit`.
- **Log Scrubbing:** `scrubSensitivePayload()` redacts bearer tokens, LWA secrets, emails, postcodes, and customer identifiers before logging.
- **24-Hour Amazon Notification Workflow:** Security incidents (suspected unauthorized SP-API credential access, cross-tenant breach, or anomalous RDT invocation) trigger the Super Admin **24h Incident Notification** workflow (`/api/admin/spapi/incident-alert`) targeting **`security@amazon.com`** within **24 hours** of detection.

### 2.4 24-Hour Access Revocation & Vulnerability Remediation SLAs
- **Offboarding (<= 24 Hours):** Employee, contractor, or third-party termination/role change immediately revokes active Bearer tokens (`revokedAt`) via `/api/admin/spapi/revoke-access` and rotates impacted credentials.
- **Vulnerability Management Cadence:**
  - **Critical-risk vulnerabilities:** Remediated within **7 days** of discovery.
  - **High-risk vulnerabilities:** Remediated within **30 days** of discovery.
  - Operational review cadence tracked in Governance Console: bi-weekly access audit, monthly key-rotation verification, quarterly RDT/firewall review, annual DPP assessment.

---

## 3. Amazon Data Protection Policy (DPP) — Section 2 Controls (PII & Restricted Data)

### 3.1 Non-PII Partner Boundary (Data Minimization)
- **External Partner Exclusion:** External Brand, BWS, and Talent Partner API responses (`/api/partner/summary`, `/api/partner/pos/ack`) strip all customer PII and internal financial spread fields via `sanitizePoForPartner()` and `sanitizePayoutForPartner()`.
- **Displayed Partner Data:** Partners receive **only** ASIN-level unit quantities, Amazon FC routing (e.g., `BHX4`, `EDI4`, `XUKD`), shipment/PO status, and net Brand Payout figures.
- **Restricted Data Tokens (RDT):** RDT exchange (`/api/spapi/rdt-check`) is isolated to `super_admin` server routes and is never issued or forwarded to browser clients or partner accounts.

### 3.2 30-Day Post-Delivery PII Retention & Auto-Purge
- **Automated Purge Daemon (`server.ts`):** Runs at server boot and every **15 minutes** (`purgeExpiredPii(now)`), wiping any PII buffer older than **30 days** (`> 30d` past `deliveredAt`).
- **Manual Verification Sweep:** Super Admins can trigger `/api/admin/spapi/purge-pii` on demand (including dry/sample verification) and inspect the cryptographically chained purge count in the SP-API Governance screen.

---

## 4. Amazon Acceptable Use Policy (AUP) Alignment
- **1P Vendor Central Scope:** SP-API data is used exclusively to operate authorized vendor supply chain fulfilment, ASIN inventory forecasting, Vendor Central PO acknowledgement, and Brand Partner payout accounting.
- **Zero Unauthorized Scraping or Redistribution:** No buyer contact details are ever exported for marketing, off-Amazon solicitation, or partner CRM sharing.
- **Alcohol (BWS) Advertising Guardrails:** Age-restricted 18+ copy and CAP/ASA compliance checks run prior to campaign dispatch, blocking non-compliant Alexa Voice alcohol promotions.

---

## 5. Verification Checklist

| Control | Implementation Location | Verification Endpoint / Check |
| :--- | :--- | :--- |
| Server-side ASIN/Tenant Isolation | `server/authMiddleware.ts` (`resolvePinnedTenant`) | `GET /api/partner/summary?brandId=<other>` -> `403` |
| AES-256-GCM Secret Custody | `server/spapiVault.ts` (`sealSecret`, `rotateMasterKey`) | `POST /api/admin/spapi/rotate-key` |
| 30-Day PII Auto-Purge | `server/platformState.ts` (`purgeExpiredPii`), `server.ts` | `POST /api/admin/spapi/purge-pii` |
| 24h Access Revocation | `server/platformState.ts` (`revokeAccessRecord`) | `POST /api/admin/spapi/revoke-access` |
| 24h `security@amazon.com` Alert | `server/platformState.ts` (`triggerSecurityIncident`) | `POST /api/admin/spapi/incident-alert` |
| Partner Non-PII / No Margin Leak | `server/platformState.ts` (`sanitizePoForPartner`) | `GET /api/partner/summary` omits spread/PII |
