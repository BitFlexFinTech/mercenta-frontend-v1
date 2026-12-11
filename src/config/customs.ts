/**
 * §Stage-3 — Mercenta's OWN customs identity.
 *
 * Mercenta Partners is the Importer of Record. These numbers are what HMRC
 * customs actually uses on commercial invoices, packing lists and
 * declarations — they are AUTO-POPULATED into every generated document.
 * Brands NEVER register for a UK EORI or UK VAT number; that is a core part
 * of the service.
 *
 * §MILESTONE A (2026-12-04) — REPOINTED to the statutory SSOT. The values
 * below are DERIVED from `src/config/company.ts` (COMPANY_REGISTRATION /
 * COMPANY_TAX_REGISTRATION), the single source of truth owned by the Company
 * Control Centre — this module never holds its own copy of the numbers, so
 * the EORI/VAT/address can never drift. The old placeholder strings
 * (`GB-EORI-PENDING-REGISTRATION` / `GB-VAT-PENDING-REGISTRATION` /
 * "Distribution Hub, Northampton") are gone everywhere.
 */
import { COMPANY_REGISTRATION, COMPANY_TAX_REGISTRATION } from './company';
import { SHIPPING_INCOTERM } from './shippingCommercial';

/** Mercenta's UK EORI (Importer of Record) — derived from the statutory SSOT. */
export const MERCENTA_EORI = COMPANY_TAX_REGISTRATION.eoriNumber;

/** Mercenta's UK VAT number — derived from the statutory SSOT. */
export const MERCENTA_VAT = COMPANY_TAX_REGISTRATION.vatNumber;

/** Registered UK address used on declarations — derived from the statutory SSOT. */
export const MERCENTA_REGISTERED_ADDRESS = `${COMPANY_REGISTRATION.legalName}, ${COMPANY_REGISTRATION.registrar.registeredOfficeAddress ?? ''}`.replace(/, $/, '');

/**
 * §P6 (2026-12-11) — REPOINTED to the ONE owner. This used to hold its own copy
 * ('DAP'), which DISAGREED with the recorded owner decision D3 and with
 * `shippingCommercial.ts → SHIPPING_INCOTERM` ('DDP') — so the customs invoice
 * (`src/lib/customsDocs.ts`) printed a different Incoterm from the one the business
 * had decided. It now DERIVES from the single owner, so the two can never drift.
 */
export const DEFAULT_INCOTERMS = SHIPPING_INCOTERM;

/**
 * §Stage-3 — EU Market feature flag.
 * UK-only for now. When product/market strategy changes, flip this flag and
 * the disabled module (Super Admin → Settings) becomes buildable without a
 * rebuild from scratch.
 */
export const EU_MARKET_ENABLED = false;

