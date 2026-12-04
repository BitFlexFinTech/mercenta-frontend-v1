import { CORPORATE_HOST, resolvePlatformOrigin } from "./activeHost";

/**
 * §DOORS (2026-12-03, OWNER INSTRUCTION) — the corporate-site gate.
 *
 * The corporate website (mercenta.co.uk) opens EVERY public page freely, but the
 * platform stays behind its own address (app.mercenta.co.uk). This module is the
 * ONE owner of that decision: while PLATFORM_READY is false, the ONLY gated
 * controls are the ones that would take a visitor INTO the platform (Partner
 * Login and any portal redirect). Everything public — Explore UK Market Fit, the
 * marketing pages, navigation, footer, enquiry forms, /privacy, /terms,
 * /amazon-ads and /compliance/* — stays free. On the demo host the gate is
 * inactive, so the one-click demo logins keep working there.
 *
 * §MILESTONE B — the platform origin is ACTIVE-HOST aware (resolved by
 * src/config/activeHost.ts): on the demo mirror links point to demo.mercenta.co.uk,
 * elsewhere (including SSR/build) to the production host. The corporate hostname
 * is the single CORPORATE_HOST constant, never re-typed here.
 */
export const PLATFORM_ORIGIN = resolvePlatformOrigin();
export const PLATFORM_READY = false;
export const CORPORATE_PRODUCTION_HOST = CORPORATE_HOST;

export function platformLinksGated(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.location.hostname.replace(/^www\./, "") === CORPORATE_PRODUCTION_HOST &&
    !PLATFORM_READY
  );
}

export const DOORS_NOTICE =
  "The Mercenta platform opens soon. Explore the full platform demo at demo.mercenta.co.uk.";
