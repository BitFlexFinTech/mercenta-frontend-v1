/**
 * §OWNER RULE (2026-12-05) — THE DEMO ADDRESS SHOWS THE PLATFORM'S OWN SAMPLE DATA.
 *
 * The owner's words: "demo.mercenta.co.uk is the one with all the demo data that we
 * can play around with". The platform's sample agencies and talents (19 agencies,
 * 55 talents) live in the platform's OWN back-end — `server/talentAgencySeed.ts` —
 * which the page normally reaches over `/api/agencies`.
 *
 * On a static host there is no back-end running, so the demo address showed
 * "Global Talent Agency Admin Portals (0 Active Agencies)". This module exposes that
 * SAME seed to the page: it is IMPORTED, never copied, so the sample dataset still
 * has exactly ONE owner and the two can never drift apart.
 *
 * USED ONLY IN DEMO MODE (`isDemoEnvironment()` — see `fetchAgencies`). On the live
 * platform (app.mercenta.co.uk) the list stays EMPTY: sample data is never shown on
 * live. `scripts/validate-demo-dataset.mjs` proves that, and fails if the sample
 * values ever stop fitting the client's own types.
 */
import type { TalentAgencyDto } from '@/lib/api/platformClient';
import { createInitialAgencies } from '../../../server/talentAgencySeed.ts';

/** The platform's sample agencies/talents, from the ONE seed the back-end serves. */
export function demoTalentAgencies(): TalentAgencyDto[] {
  return createInitialAgencies();
}
