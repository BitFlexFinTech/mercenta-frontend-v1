/**
 * §P7 (2026-12-11) — THE DUTY ENGINE. ONE answer, always stated, never invented.
 *
 * THE CONTRACT, in three sentences:
 *   1. A duty figure is produced ONLY from a rate the publisher actually states
 *      for the goods' commodity code (see `src/config/ukGlobalTariff.ts`).
 *   2. When the goods cannot be resolved to a single rate, the engine says so,
 *      states WHY, states what would fix it, and marks the figure for review —
 *      it never returns a default and it never returns a blank.
 *   3. Every answer carries its BASIS (the commodity code, the description, the
 *      kind of rate) and its SOURCE (the publisher, named, with the date the
 *      figure was read), so no surface can present a duty figure without saying
 *      where it came from.
 *
 * WHAT IT REFUSES, deliberately:
 *   · a blank or missing code          → unclassified, reason stated;
 *   · a 4-digit heading only           → unclassified, because one heading holds
 *                                        subheadings at DIFFERENT rates, so a
 *                                        heading cannot yield a rate;
 *   · a code absent from the snapshot  → unclassified, with the live-reader seam
 *                                        (`server/ukTariffLookup.ts`) named as the
 *                                        way to read the publisher directly;
 *   · a preference that was never measured → NOT applied (the absence of a
 *                                        measurement is not a zero rate), and the
 *                                        figure is flagged for review.
 *
 * THE LOWEST LAWFUL AMOUNT (owner decision D3). Where the caller states a
 * preference claim AND the publisher measured a lower preferential rate for that
 * code, the engine applies the lower rate and says which scheme it came from. It
 * never invents a preference, and it never applies an unmeasured one.
 */
import {
  UK_GLOBAL_TARIFF_SOURCE_LABEL,
  UK_GLOBAL_TARIFF_RETRIEVED_ON,
  DUTY_UNCLASSIFIED_REQUIRED_ACTION,
  findTariffMatch,
  normaliseHsCode,
  type UkGlobalTariffRate,
} from '@/config/ukGlobalTariff';

/** The kind of rate the answer rests on. `null` only when nothing was resolved. */
export type DutyRateKind = 'third_country' | 'preference' | null;

export interface DutyPreferenceOutcome {
  /** The scheme the caller said it was claiming, or null when none was claimed. */
  claimed: string | null;
  /** True when the measured preferential rate was applied. */
  applied: boolean;
  /** The scheme whose measured rate was applied. */
  scheme: string | null;
  /** True when a preference was claimed but the publisher showed no rate for it. */
  unverified: boolean;
  /** Plain statement of what happened to the claim. Never empty. */
  note: string;
}

export interface DutyResolutionClassified {
  state: 'classified';
  /** A classified rate is never "uncertain" — but it may still need review. */
  uncertain: false;
  hsCode: string;
  ratePct: number;
  rateKind: Exclude<DutyRateKind, null>;
  matchedBy: 'exact' | 'subheading';
  /** The measured row the answer rests on. */
  row: UkGlobalTariffRate;
  preference: DutyPreferenceOutcome;
  basis: string;
  source: string;
  retrievedOn: string;
  /** True when a human must look at this before it is billed. */
  requiresReview: boolean;
  reviewReasons: readonly string[];
}

export interface DutyResolutionUnclassified {
  state: 'unclassified';
  uncertain: true;
  hsCode: string | null;
  /** Explicitly null, and accompanied by `reason` — never blank, never a default. */
  ratePct: null;
  rateKind: null;
  matchedBy: 'heading' | 'none';
  /** The measured rows that share the heading, when a heading matched. */
  headingRows: readonly UkGlobalTariffRate[];
  preference: DutyPreferenceOutcome;
  basis: string;
  reason: string;
  requiredAction: string;
  source: string;
  retrievedOn: string;
  requiresReview: true;
  reviewReasons: readonly string[];
}

export type DutyResolution = DutyResolutionClassified | DutyResolutionUnclassified;

export interface ResolveDutyRateInput {
  /** The goods' commodity code, however the caller holds it (dots/spaces are fine). */
  hsCode?: string | null;
  /** The country the goods originate in (kept for the basis, not used to guess a rate). */
  originCountryCode?: string | null;
  /** The preferential scheme the caller believes it can claim, if any. */
  preferenceClaimed?: string | null;
}

const NO_PREFERENCE: DutyPreferenceOutcome = {
  claimed: null,
  applied: false,
  scheme: null,
  unverified: false,
  note: 'No tariff preference was claimed, so the UK Global Tariff Third country duty applies.',
};

function sourceLine(): string {
  return `${UK_GLOBAL_TARIFF_SOURCE_LABEL}; figures read on ${UK_GLOBAL_TARIFF_RETRIEVED_ON}`;
}

function unclassified(
  code: string,
  matchedBy: 'heading' | 'none',
  reason: string,
  headingRows: readonly UkGlobalTariffRate[] = []
): DutyResolutionUnclassified {
  return {
    state: 'unclassified',
    uncertain: true,
    hsCode: code || null,
    ratePct: null,
    rateKind: null,
    matchedBy,
    headingRows,
    preference: NO_PREFERENCE,
    basis: `${reason} No duty rate is stated for these goods, because a rate the publisher does not state would be an invention.`,
    reason,
    requiredAction: DUTY_UNCLASSIFIED_REQUIRED_ACTION,
    source: sourceLine(),
    retrievedOn: UK_GLOBAL_TARIFF_RETRIEVED_ON,
    requiresReview: true,
    reviewReasons: [reason],
  };
}

/**
 * Resolve the duty rate for a consignment's goods. Pure and synchronous: it reads
 * the cited snapshot only, so it is safe in a browser, in demo mode and in a
 * server route alike, and it makes no network call.
 */
export function resolveDutyRate(input: ResolveDutyRateInput): DutyResolution {
  const code = normaliseHsCode(input.hsCode);

  if (!code) {
    return unclassified(
      '',
      'none',
      'No commodity code was supplied for these goods, so the UK Global Tariff rate for them is unknown.'
    );
  }

  const match = findTariffMatch(code);

  if (match.kind === 'heading') {
    const rates = Array.from(new Set(match.headingRows.map((r) => r.thirdCountryDutyPct)))
      .sort((a, b) => a - b)
      .map((p) => `${p.toFixed(2)}%`)
      .join(' and ');
    const reason = match.headingRatesDisagree
      ? `The code supplied (${code}) identifies only heading ${code.slice(0, 4)}, and the publisher's own records for that heading carry MORE THAN ONE duty rate (${rates}), so no single lawful rate can be derived from it.`
      : `The code supplied (${code}) identifies only heading ${code.slice(0, 4)}; a heading alone does not identify the goods precisely enough for the publisher's rate to be applied.`;
    return unclassified(code, 'heading', reason, match.headingRows);
  }

  if (match.kind === 'none' || !match.row) {
    return unclassified(
      code,
      'none',
      `Commodity code ${code} is not in the platform's pinned UK Global Tariff snapshot, and no measured record shares its heading. The publisher can be read directly (server/ukTariffLookup.ts) to obtain its rate.`
    );
  }

  const row = match.row;
  const thirdCountry = row.thirdCountryDutyPct;
  const claimed = String(input.preferenceClaimed ?? '').trim() || null;

  let ratePct = thirdCountry;
  let rateKind: Exclude<DutyRateKind, null> = 'third_country';
  let preference: DutyPreferenceOutcome = NO_PREFERENCE;
  const reviewReasons: string[] = [];

  if (claimed) {
    const measured = row.preferenceDutyPct[claimed];
    if (measured === undefined) {
      preference = {
        claimed,
        applied: false,
        scheme: null,
        unverified: true,
        note:
          `A tariff preference under "${claimed}" was claimed, but the publisher's record for ` +
          `${row.commodityCode} shows no rate under that scheme, so it was NOT applied — an unmeasured ` +
          'preference is not a zero rate. The Third country duty applies until the claim is evidenced.',
      };
      reviewReasons.push(preference.note);
    } else if (measured < thirdCountry) {
      ratePct = measured;
      rateKind = 'preference';
      preference = {
        claimed,
        applied: true,
        scheme: claimed,
        unverified: false,
        note: `Preferential rate applied under "${claimed}" (${measured.toFixed(2)}%), which is lower than the Third country duty (${thirdCountry.toFixed(2)}%).`,
      };
    } else {
      preference = {
        claimed,
        applied: false,
        scheme: claimed,
        unverified: false,
        note: `A tariff preference under "${claimed}" was measured at ${measured.toFixed(2)}%, which is not lower than the Third country duty (${thirdCountry.toFixed(2)}%), so the Third country duty applies.`,
      };
    }
  }

  const basis =
    rateKind === 'preference'
      ? `UK Global Tariff preferential rate ${ratePct.toFixed(2)}% under "${preference.scheme}" for commodity ${row.commodityCode} (${row.commodityDescription}); the Third country duty for the same code is ${thirdCountry.toFixed(2)}%.`
      : `UK Global Tariff Third country duty (ERGA OMNES) ${ratePct.toFixed(2)}% for commodity ${row.commodityCode} (${row.commodityDescription}).`;

  return {
    state: 'classified',
    uncertain: false,
    hsCode: row.commodityCode,
    ratePct,
    rateKind,
    matchedBy: match.kind,
    row,
    preference,
    basis,
    source: sourceLine(),
    retrievedOn: UK_GLOBAL_TARIFF_RETRIEVED_ON,
    requiresReview: reviewReasons.length > 0,
    reviewReasons,
  };
}

/** The duty amount for a customs value, or `null` when no rate is resolved. */
export function dutyAmountGbp(customsValueGbp: number, resolution: DutyResolution): number | null {
  if (resolution.state !== 'classified') return null;
  const value = Number(customsValueGbp);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * (resolution.ratePct / 100) * 100) / 100;
}

