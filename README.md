# MERCENTA PARTNERS LTD — Unified Commerce & SP-API Platform

Unified multi-vertical Amazon 1P Vendor Central & Brand Partnership platform uniting **Core Wholesale**, **BWS Intelligence**, and **Talent Commerce** under a single **Unified Super Admin** control plane with strictly isolated **Partner Portals** and an **Express `/api/*` SP-API security gateway**.

---

## Architecture

- **Frontend:** React + TypeScript + Vite SPA styled with Tailwind CSS (`Plus Jakarta Sans`, `DM Sans`, `JetBrains Mono`; zinc scale + `#FF6A00` accent; sharp square geometry; light/dark theme toggle).
- **Backend Proxy (`server.ts`):** Express server running on port `3000` (with Vite middleware in development and static `dist/` serving in production), enforcing:
  - Server-minted HMAC-SHA256 Bearer sessions (`POST /api/auth/session`, `POST /api/auth/logout`)
  - Strict tenant pinning and HTTP `403 CROSS_TENANT_BLOCKED` isolation on `/api/partner/*`
  - Non-PII partner sanitization (hiding customer PII and internal Model B resale spread margins from external brand partners)
  - AES-256-GCM vault custody (`server/spapiVault.ts`) and SHA-256 hash-chained audit logging
  - Automated 30-day post-delivery PII purge sweep (`purgeExpiredPii`) and 24h revocation / `security@amazon.com` incident workflows

---

## Workspaces & Demo Tenants

- **Unified Super Admin (`admin`):** Full multi-vertical Control Centre (`All | Core | BWS | Talent`), consolidated Onboarding / Helpdesk / Live Chat / Ads Manager / PO & Payouts Ops, SP-API DPP Governance Console, and direct navigation into BWS Ops & Talent Ops studios (with one-click return to Core Super Admin).
- **Core Brand Partners:** Astonish, Tapatío UK, Le Creuset UK, KitKin.
- **BWS Brand Partners:** The GlenAllachie (`the-glenallachie`), Chopin Vodka (`chopin-vodka`), Kanonkop Wine Estate (`kanonkop`).
- **Talent Brand Partners:** iShowSpeed · `speed.store` (`brd-speed-store`), Scarlett Johansson · The Outset (`brd-the-outset`), Reese Witherspoon · Draper James (`brd-draper-james`).

---

## Local Development & Production Start

1. Copy `.env.example` to `.env` and set server-side secrets (never prefix backend secrets with `VITE_`).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run development server (Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
4. Build production frontend bundle and run production server:
   ```bash
   npm run build
   npm start
   ```

---

## Security & Compliance

See [`docs/AMAZON_COMPLIANCE.md`](docs/AMAZON_COMPLIANCE.md) for the complete **Amazon SP-API Data Protection Policy (DPP)** and **Acceptable Use Policy (AUP)** technical control mapping.
