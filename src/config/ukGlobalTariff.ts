/**
 * §P7 (2026-12-11) — THE ONE OWNER OF THE UK GLOBAL TARIFF DUTY DATA.
 *
 * WHY THIS MODULE EXISTS. Before P7 the import duty was a flat **4.5%** with no
 * HS code and no basis (`IMPORT_DUTY_RATE_PCT_PLACEHOLDER`), so every landed-cost
 * figure the platform showed was an INVENTION dressed as a calculation. The owner
 * rule is absolute (`data-must-be-real-sources`): a figure presented as a fact
 * must come from a real, named, published source, cited with the body that
 * publishes it and the period.
 *
 * THE SOURCE. HMRC's own **UK Trade Tariff API** (the UK Global Tariff), which is
 * the publication of the UK's import duty rates:
 *
 *     https://www.trade-tariff.service.gov.uk/api/v2/commodities/{commodityCode}
 *
 * Every rate below was RETRIEVED from that API on `UK_GLOBAL_TARIFF_RETRIEVED_ON`
 * and carries its commodity description verbatim, so the figure can be checked
 * against the publisher rather than trusted. Nothing here is estimated, modelled
 * or inferred.
 *
 * WHAT THIS MODULE DOES **NOT** DO. It does not classify goods. Choosing a
 * commodity code is a legal act that belongs to a classifier (and, at the border,
 * to HMRC). This module only answers: *given a commodity code, what does the UK
 * Global Tariff say the duty rate is, and on what basis?* When the code supplied
 * does not identify a single rate, it says so and flags the figure for review —
 * it never falls back to a default, and it never returns a blank.
 *
 * THE PREFERENCE RATES ARE MEASURED, NOT ASSUMED. A tariff preference (a lower
 * rate for goods originating in a country the UK has an agreement with) is only
 * applied when the API actually published that rate for that code AND the caller
 * states a preference claim. Where no preference was measured, the absence is
 * recorded as absent — never as 0, because "not measured" and "zero duty" are
 * different facts and only one of them is safe to bill against.
 */
import type { ApprovedCategory } from '@/types';

/** The publisher, named. This string is what a surface cites. */
export const UK_GLOBAL_TARIFF_PUBLISHER = 'HM Revenue & Customs (HMRC) — UK Trade Tariff (UK Global Tariff)';

/** The exact endpoint family the figures were read from. */
export const UK_GLOBAL_TARIFF_API_BASE = 'https://www.trade-tariff.service.gov.uk/api/v2';

/** The citation form used on a surface: publisher + publication + period. */
export const UK_GLOBAL_TARIFF_SOURCE_LABEL =
  `${UK_GLOBAL_TARIFF_PUBLISHER}; commodity records read from ${UK_GLOBAL_TARIFF_API_BASE}/commodities/{commodityCode}`;

/**
 * The date the pinned figures below were RETRIEVED from the publisher. A duty
 * rate is a moving fact (a tariff can change), so a surface must be able to say
 * when the figure was read. It is deliberately a date and not "now": the pinned
 * snapshot is a point-in-time reading, and the live lookup is what makes a
 * fresher answer possible.
 */
export const UK_GLOBAL_TARIFF_RETRIEVED_ON = '2026-12-11';

/** The state of a duty figure. There is no third state, and neither is blank. */
export const DUTY_RATE_STATES = ['classified', 'unclassified'] as const;
export type DutyRateState = (typeof DUTY_RATE_STATES)[number];

/**
 * WHAT A SURFACE MUST SAY WHEN THE GOODS ARE NOT CLASSIFIED. This is not an
 * error message: it is the honest statement of a real customs position, and it
 * is what replaces the invented 4.5% that used to be shown.
 */
export const DUTY_UNCLASSIFIED_LABEL = 'Duty not calculated — commodity code not classified';

/**
 * The action that turns an unclassified figure into a real one. Stated once so
 * every surface asks for the same thing and no screen invents its own wording.
 */
export const DUTY_UNCLASSIFIED_REQUIRED_ACTION =
  'Record the goods’ commodity code (the 10-digit UK Global Tariff code, or at least the 8-digit ' +
  'subheading) on the product, then recalculate. Duty cannot be calculated from a heading alone ' +
  'because one heading commonly contains subheadings that carry different rates.';

/** One measured UK Global Tariff rate row. */
export interface UkGlobalTariffRate {
  /** The 10-digit commodity code the figure was read from. */
  commodityCode: string;
  /** The commodity description, VERBATIM from the publisher. */
  commodityDescription: string;
  /** The Mercenta approved category this code is a measured example of, or null. */
  category: ApprovedCategory | null;
  /**
   * The **ERGA OMNES** ("all countries") Third country duty rate, per cent — the
   * UK Global Tariff's most-favoured-nation rate, which is the rate that applies
   * unless a preference is claimed and evidenced.
   */
  thirdCountryDutyPct: number;
  /**
   * Preferential rates the publisher ACTUALLY showed for this code, keyed by the
   * publisher's own scheme name. A scheme that is absent was NOT measured for
   * this code, and must never be read as zero.
   */
  preferenceDutyPct: Record<string, number>;
}

/**
 * THE PINNED SNAPSHOT — ten measured rows, one per Mercenta approved category,
 * each read from HMRC's UK Trade Tariff API on `UK_GLOBAL_TARIFF_RETRIEVED_ON`.
 *
 * These are EXAMPLES OF MEASURED RATES, not a substitute for classification: the
 * engine below looks a code up here first (fast, offline, cited) and otherwise
 * asks the publisher live. Both paths return the same shape.
 */
export const UK_GLOBAL_TARIFF_RATES: readonly UkGlobalTariffRate[] = [
  {
    commodityCode: '3304990000',
    commodityDescription: 'Other',
    category: 'Health & Personal Care',
    thirdCountryDutyPct: 0,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '9403609000',
    commodityDescription: 'Other wooden furniture',
    category: 'Home',
    thirdCountryDutyPct: 0,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '9503004100',
    commodityDescription: 'Stuffed',
    category: 'Baby',
    thirdCountryDutyPct: 4,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '4820103000',
    commodityDescription: 'Notebooks, letter pads and memorandum pads',
    category: 'Office Products',
    thirdCountryDutyPct: 0,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Comprehensive Preferences': 0,
      'CPTPP All Members': 0,
    },
  },
  {
    commodityCode: '8215201000',
    commodityDescription: 'Of stainless steel',
    category: 'Kitchen',
    thirdCountryDutyPct: 8,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 2.9,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '8518300090',
    commodityDescription: 'Other',
    category: 'Consumer Electronics',
    thirdCountryDutyPct: 0,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '8708999790',
    commodityDescription: 'Other',
    category: 'Automotive',
    thirdCountryDutyPct: 2,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '0901210000',
    commodityDescription: 'Not decaffeinated',
    category: 'Grocery',
    thirdCountryDutyPct: 6,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 2.5,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '6109902000',
    commodityDescription: 'Of wool or fine animal hair or man-made fibres',
    category: 'Apparel',
    thirdCountryDutyPct: 12,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 9.6,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
  {
    commodityCode: '8471606000',
    commodityDescription: 'Keyboards',
    category: 'Personal Computer',
    thirdCountryDutyPct: 0,
    preferenceDutyPct: {
      'European Union': 0,
      CARIFORUM: 0,
      'Eastern and Southern Africa States': 0,
      'SADC EPA': 0,
      'Developing Countries Trading Scheme (DCTS) - Standard Preferences': 0,
      'Developing Countries Trading Scheme (DCTS) - Enhanced Preferences': 0,
    },
  },
];
/** How a supplied code matched a measured row. `heading` is NOT a rate match. */
export const TARIFF_MATCH_KINDS = ['exact', 'subheading', 'heading', 'none'] as const;
export type TariffMatchKind = (typeof TARIFF_MATCH_KINDS)[number];

/** The digit length of each level of a UK Global Tariff code. */
export const HS_CODE_HEADING_DIGITS = 4;
export const HS_CODE_SUBHEADING_DIGITS = 8;
export const HS_CODE_COMMODITY_DIGITS = 10;

/** Strip everything that is not a digit, so `3304.99.00.00` and `3304990000` agree. */
export function normaliseHsCode(raw: string | null | undefined): string {
  return String(raw ?? '').replace(/\D/g, '');
}

/** A heading-level match's description, taken from the measured rows that share it. */
export function tariffRowsForHeading(heading: string): readonly UkGlobalTariffRate[] {
  return UK_GLOBAL_TARIFF_RATES.filter((r) => r.commodityCode.startsWith(heading));
}

export interface TariffMatch {
  kind: TariffMatchKind;
  /** The measured row the match resolved to (absent for a heading-only match). */
  row: UkGlobalTariffRate | null;
  /** For a heading-only match: the measured rows that share the heading. */
  headingRows: readonly UkGlobalTariffRate[];
  /** True when the heading's measured rows carry MORE THAN ONE distinct rate. */
  headingRatesDisagree: boolean;
}

/**
 * Look a supplied commodity code up in the pinned snapshot.
 *
 * THE THREE OUTCOMES, and why the third one is not a rate:
 *   · `exact`      — the supplied 10-digit code is a measured row: a single rate.
 *   · `subheading` — the supplied 8-digit subheading is a measured row's first 8
 *                    digits: still a single rate for that subheading.
 *   · `heading`    — only the 4-digit heading matched. A heading commonly holds
 *                    subheadings at DIFFERENT rates (measured example: heading
 *                    8215 holds 8.00% for stainless-steel sets and other rates
 *                    elsewhere), so a heading CANNOT yield a rate. It is returned
 *                    as a match so the engine can say precisely why it refuses.
 */
export function findTariffMatch(rawHsCode: string | null | undefined): TariffMatch {
  const code = normaliseHsCode(rawHsCode);
  if (!code) return { kind: 'none', row: null, headingRows: [], headingRatesDisagree: false };

  const exact = UK_GLOBAL_TARIFF_RATES.find((r) => r.commodityCode === code);
  if (exact) return { kind: 'exact', row: exact, headingRows: [], headingRatesDisagree: false };

  if (code.length >= HS_CODE_SUBHEADING_DIGITS) {
    const sub = code.slice(0, HS_CODE_SUBHEADING_DIGITS);
    const bySub = UK_GLOBAL_TARIFF_RATES.find((r) => r.commodityCode.slice(0, HS_CODE_SUBHEADING_DIGITS) === sub);
    if (bySub) return { kind: 'subheading', row: bySub, headingRows: [], headingRatesDisagree: false };
  }

  if (code.length >= HS_CODE_HEADING_DIGITS) {
    const heading = code.slice(0, HS_CODE_HEADING_DIGITS);
    const rows = tariffRowsForHeading(heading);
    if (rows.length) {
      const distinct = new Set(rows.map((r) => r.thirdCountryDutyPct));
      return { kind: 'heading', row: null, headingRows: rows, headingRatesDisagree: distinct.size > 1 };
    }
  }

  return { kind: 'none', row: null, headingRows: [], headingRatesDisagree: false };
}
