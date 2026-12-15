/**
 * §R55b — THE BRAND MENU'S HONESTY MAP (one owner).
 *
 * WHY THIS FILE EXISTS. The brand menu showed every view as if it were equally finished, so a
 * brand (or the owner) could not tell which screens read real saved data, which show sample data,
 * which are blocked on a third party, and which merely guide. That is the "visible but not working"
 * defect. This file is the ONE owner of each brand view's real stage — the sidebar chip and the
 * on-screen banner both read it, and `scripts/validate-brand-menu-status.mjs` fails the build if a
 * menu item is missing here (or this file names a view the menu does not have).
 *
 * RULES THIS FILE OBEYS.
 *   · Every entry is EVIDENCE-BASED (read from the screen's own data wiring), never aspirational.
 *   · `live` entries show NO chip and NO banner — a working screen stays clean.
 *   · Every non-live entry carries a PLAIN-ENGLISH reason a brand can understand.
 *   · Changing a screen's wiring REQUIRES updating its entry in the same change (rule 13).
 */

export type BrandViewStage =
  /* reads and writes real, saved data end to end */
  | 'live'
  /* shows real saved data, but nothing on the screen saves */
  | 'read_only'
  /* part of the screen is live, part is sample data — the reason says which */
  | 'partial'
  /* content comes from the platform's demo fixtures; empty on a real brand */
  | 'demo_only'
  /* works in the browser session only; nothing is saved yet */
  | 'session_only'
  /* blocked on Amazon API roles (shipments / invoices / returns feed) */
  | 'awaiting_amazon'
  /* blocked on a third party's credentials (DHL, Amazon Ads) */
  | 'awaiting_credentials'
  /* the real operation is not built yet (e.g. carrier booking) */
  | 'in_development'
  /* guidance content only; reads and saves nothing */
  | 'guidance';

export interface BrandViewStatusEntry {
  stage: BrandViewStage;
  /** Plain-English explanation shown on the screen. Required for every non-live stage. */
  reason?: string;
}

/** Short chip labels. Same words everywhere (never a synonym). */
export const BRAND_STAGE_LABEL: Record<BrandViewStage, string> = {
  live: 'Live',
  read_only: 'Read-only',
  partial: 'Partly live',
  demo_only: 'Demo data only',
  session_only: 'Not saved yet',
  awaiting_amazon: 'Awaiting Amazon',
  awaiting_credentials: 'Awaiting credentials',
  in_development: 'In development',
  guidance: 'Guidance only',
};

/**
 * The audit (2026-12-15) — every id in `CORE_BRAND_NAV_ITEMS` (src/components/layout/Sidebar.tsx),
 * stage proved by reading the screen's own wiring.
 */
export const BRAND_VIEW_STATUS: Record<string, BrandViewStatusEntry> = {
  overview: {
    stage: 'demo_only',
    reason:
      'The dashboard figures come from the sample scenario, so on the live app it is hidden — a brand lands on Purchase Orders instead.',
  },
  purchase_orders: { stage: 'live' },
  vendor_orders: { stage: 'live' },
  dhl_hub: {
    stage: 'awaiting_credentials',
    reason: 'DHL account details are not connected yet, so bookings cannot be placed from here.',
  },
  logistics: {
    stage: 'in_development',
    reason:
      'Carrier booking is not built yet. DHL tracking works once the account is connected, but a booking cannot be placed from here.',
  },
  returns: {
    stage: 'demo_only',
    reason: 'No returns feed is connected yet — this screen can only show sample data.',
  },
  work: {
    stage: 'session_only',
    reason: 'Tasks are held in this browser session only; they are not saved yet.',
  },
  calendar: {
    stage: 'session_only',
    reason: 'Calendar entries follow the same session-only task list; they are not saved yet.',
  },
  catalog: { stage: 'live' },
  inventory: {
    stage: 'read_only',
    reason: 'Shows the availability in your catalogue. There is no separate stock feed yet.',
  },
  commercial_readiness: {
    stage: 'guidance',
    reason: 'A guidance checklist for going commercial — it does not read or save your data.',
  },
  lift_off: {
    stage: 'guidance',
    reason: 'Programme guidance and milestones — it does not read or save your data.',
  },
  onboarding: { stage: 'live' },
  compliance: {
    stage: 'read_only',
    reason: 'Requirements are derived from your orders and products. Approval happens on Mercenta’s side.',
  },
  contracts: {
    stage: 'read_only',
    reason: 'Contracts issued to you appear here. Signing happens in Onboarding & Legal.',
  },
  analytics: {
    stage: 'read_only',
    reason: 'Calculated from your purchase orders; nothing on this screen is editable.',
  },
  ads_management: {
    stage: 'awaiting_credentials',
    reason: 'Amazon Ads credentials are not connected yet, so no advertising data can be read.',
  },
  market: {
    stage: 'partial',
    reason: 'Your listing reviews are saved. The prospect lists are sample data.',
  },
  reports: {
    stage: 'read_only',
    reason: 'Built from your purchase orders; nothing on this screen is editable.',
  },
  documents: {
    stage: 'read_only',
    reason: 'Documents you or Mercenta uploaded; this screen does not create or change them.',
  },
  cases: {
    stage: 'partial',
    reason: 'Cases you open are real and reach Mercenta. The order picker lists sample orders only.',
  },
  team: {
    stage: 'demo_only',
    reason: 'Team members are sample data; messaging to real people is not connected yet.',
  },
  settings: { stage: 'live' },
};

export function brandViewStatusFor(viewId: string | undefined | null): BrandViewStatusEntry | null {
  if (!viewId) return null;
  return BRAND_VIEW_STATUS[viewId] ?? null;
}