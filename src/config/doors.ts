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

/**
 * §REPOINTED 2026-12-05 (owner instruction) — THE GATE IS SILENT; THE PUBLIC SITE
 * NEVER ADVERTISES OR LINKS THE BACKEND. This module used to export
 * `DOORS_NOTICE` ("The Mercenta platform opens soon. Explore the full platform
 * demo at demo.mercenta.co.uk."), which `DoorsNotice.tsx` rendered as a
 * full-viewport / dismissible panel carrying a BUTTON straight to the
 * demonstration build. The owner's instruction, on finding that panel and button
 * reachable from the public homepage: "why the hell would you put that on the
 * homepage and add a button that says explore live demo to the public showing
 * them the backend… delete that message and that button now." The export and the
 * component are REMOVED (rule 07 — fixed at source, not mirrored); a gated click
 * now navigates nowhere and shows nothing. No file under `src/` may reintroduce
 * the notice text, the demo-invitation phrasing or the button label.
 */
