/**
 * §P5 (2026-12-11) — THE SERVER-ONLY OPAQUE-RATE MAP.
 *
 * WHY THIS FILE IS SEPARATE. `src/config/shippingChannels.ts` is the PUBLIC,
 * browser-safe list (rateId + channelCode + channelName). THIS file holds the one
 * fact that must never reach a browser: which carrier service code an opaque
 * `rateId` resolves to. If a browser bundle carried this map, a brand could read
 * it and map a rateId back to the carrier's product code — which would defeat the
 * whole white-label. So the map lives in `server/`, and
 * `scripts/validate-white-label-rates.mjs` FAILS if any browser component imports
 * it.
 *
 * The carrier service code ('P' / 'Y' / 'K') is INTERNAL. A brand selects a
 * `rateId`; the server resolves it here and the code never travels to the brand.
 */
import { MERCENTA_CHANNELS, type MercentaChannel } from '../src/config/shippingChannels.ts';

export type CarrierServiceCode = 'P' | 'Y' | 'K';

const RATE_TO_SERVICE: Record<string, CarrierServiceCode> = {
  'MR-EXP-4F2A91': 'P',
  'MR-EXP-9C1B47': 'Y',
  'MR-EXP-7D3E28': 'K',
};

/**
 * Resolve the OPAQUE `rateId` a brand selected back to the INTERNAL carrier
 * service code. An unknown or missing rateId FAILS CLOSED to the default rate —
 * never to a carrier value the caller supplied.
 */
export function serviceCodeForRateId(rateId: string | undefined): CarrierServiceCode {
  return RATE_TO_SERVICE[rateId ?? ''] ?? 'P';
}

/** The Mercenta channel a carrier service code belongs to (never the reverse leak). */
export function channelForServiceCode(code: string | undefined): MercentaChannel {
  const rateId = Object.keys(RATE_TO_SERVICE).find((k) => RATE_TO_SERVICE[k] === code);
  return MERCENTA_CHANNELS.find((c) => c.rateId === rateId) ?? MERCENTA_CHANNELS[0];
}

/** The public channel list, each paired with its INTERNAL service code (server use only). */
export function channelsWithService(): Array<MercentaChannel & { serviceCode: CarrierServiceCode }> {
  return MERCENTA_CHANNELS.map((c) => ({ ...c, serviceCode: RATE_TO_SERVICE[c.rateId] ?? 'P' }));
}
