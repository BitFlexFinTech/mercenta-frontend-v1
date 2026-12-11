/**
 * §P5 (2026-12-11) — THE PUBLIC, BROWSER-SAFE WHITE-LABEL RATE IDENTITY.
 *
 * WHY THIS EXISTS. The rate engine returned the CARRIER's own product code
 * ('P' / 'Y' / 'K') and the carrier's own product name ("DHL Express Worldwide
 * (Priority)") straight to a BRAND. That is a carrier exposure, and the owner's
 * model is that the CARRIER BILLS MERCENTA and MERCENTA BILLS THE BRAND — so a
 * brand must never see a carrier name, product code, account number or billing
 * group. The literal-token gate (`validate-no-carrier-exposure`) CANNOT catch
 * this class, because the leak is a RUNTIME VALUE, not a literal in the JSX.
 *
 * WHAT THIS IS. The ONE owner of the BRAND-FACING rate identity:
 *   - `rateId`      — an opaque token the brand selects; it reveals nothing.
 *   - `channelCode` — the Mercenta channel the rate belongs to.
 *   - `channelName` — the brand-facing display name.
 *
 * DELIBERATELY ABSENT: the mapping from a `rateId` to the underlying carrier
 * service code. That map is SERVER-ONLY (`server/shippingRateMap.ts`) so it can
 * never reach a browser bundle — a bundle that carried it would let a brand map a
 * rateId back to the carrier's product code, which would defeat the white-label.
 * `scripts/validate-white-label-rates.mjs` proves this file carries no carrier
 * service code and that no browser component imports the server-only map.
 *
 * This module imports NO `@/` alias, so the plain-node server reads the SAME list
 * as the browser — the same rule that makes `shippingCommercial.ts` one owner.
 */

export interface MercentaChannel {
  /** Opaque, stable rate identity the brand selects. Reveals no carrier detail. */
  rateId: string;
  /** The Mercenta channel this rate belongs to. */
  channelCode: string;
  /** Brand-facing display name. */
  channelName: string;
}

/** The Mercenta channel every rate belongs to (the brand-facing network name). */
export const MERCENTA_EXPRESS_CHANNEL = 'MER-EXPRESS-NETWORK';

export const MERCENTA_CHANNELS: MercentaChannel[] = [
  {
    rateId: 'MR-EXP-4F2A91',
    channelCode: MERCENTA_EXPRESS_CHANNEL,
    channelName: 'Mercenta Express Network — Priority',
  },
  {
    rateId: 'MR-EXP-9C1B47',
    channelCode: `${MERCENTA_EXPRESS_CHANNEL}-NOON`,
    channelName: 'Mercenta Express Network — Timed Noon',
  },
  {
    rateId: 'MR-EXP-7D3E28',
    channelCode: `${MERCENTA_EXPRESS_CHANNEL}-EARLY`,
    channelName: 'Mercenta Express Network — Early Morning',
  },
];

