/**
 * §MILESTONE A — WORLDWIDE COUNTRY OF ORIGIN & UK PREFERENTIAL DUTY ENGINE
 * (onboarding Step 4).
 *
 * Resolves the ACTIVE UK trade agreement / tariff tier for any exporting
 * country globally, used to produce the "Worldwide Origin Statement" on
 * customs invoices and ASNs. DETERMINISTIC, declarative, and FAIL-CLOSED:
 * an unknown country resolves to MFN (non-preferential) — never a guess at a
 * preferential rate.
 *
 * Regimes covered:
 *   · UK–EU TCA            — EU-27
 *   · CPTPP                — the 11 CPTPP nations (UK accession 2024)
 *   · EFTA & Bilaterals    — Iceland, Liechtenstein, Norway, Switzerland
 *   · UK EPAs              — SACU+M, CARIFORUM, ESA (EAC), Kenya, Ghana,
 *                            Côte d'Ivoire, Cameroon, Egypt, Morocco, Tunisia,
 *                            Jordan, Palestinian Authority, Pacific
 *   · UK DCTS (3 tiers)    — Generalised Scheme of Preferences replacement
 *   · MFN                  — everything else (non-preferential)
 *
 * The tier list is a CONFIGURED FACT (the UK's published agreement partners),
 * declared once here so every surface reads the same truth.
 */
export type OriginRegime =
  | 'uk_eu_tca'
  | 'cptpp'
  | 'efta'
  | 'uk_epa'
  | 'dcts_tier1'
  | 'dcts_tier2'
  | 'dcts_tier3'
  | 'mfn_non_preferential';

export interface OriginResolution {
  country: string;
  regime: OriginRegime;
  /** Human label for the origin statement. */
  statement: string;
  /** Whether the regime is preferential (reduced/zero duty). */
  preferential: boolean;
}

export const ORIGIN_REGIME_LABELS: Record<OriginRegime, string> = {
  uk_eu_tca: 'UK–EU Trade & Cooperation Agreement',
  cptpp: 'CPTPP (Comprehensive and Progressive Agreement for Trans-Pacific Partnership)',
  efta: 'EFTA / UK bilateral agreement',
  uk_epa: 'UK Economic Partnership Agreement (EPA)',
  dcts_tier1: 'UK Developing Countries Trading Scheme — Tier 1 (LDCs)',
  dcts_tier2: 'UK Developing Countries Trading Scheme — Tier 2',
  dcts_tier3: 'UK Developing Countries Trading Scheme — Tier 3',
  mfn_non_preferential: 'MFN — Non-preferential (UK Global Tariff)',
};

/** EU-27 (UK–EU TCA). */
const EU_27 = [
  'Austria', 'Belgium', 'Bulgaria', 'Croatia', 'Cyprus', 'Czechia', 'Czech Republic',
  'Denmark', 'Estonia', 'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Ireland',
  'Italy', 'Latvia', 'Lithuania', 'Luxembourg', 'Malta', 'Netherlands', 'Poland',
  'Portugal', 'Romania', 'Slovakia', 'Slovenia', 'Spain', 'Sweden',
];

/** CPTPP — the 11 signatories (UK acceded 2024). */
const CPTPP = [
  'Australia', 'Brunei', 'Canada', 'Chile', 'Japan', 'Malaysia', 'Mexico',
  'New Zealand', 'Peru', 'Singapore', 'Vietnam',
];

/** UK EPAs (economic partnership agreements) — country groups. */
const EPA_COUNTRIES = [
  // SACU+M
  'South Africa', 'Botswana', 'Lesotho', 'Namibia', 'Eswatini', 'Mozambique',
  // CARIFORUM
  'Antigua and Barbuda', 'Bahamas', 'Barbados', 'Belize', 'Dominica',
  'Dominican Republic', 'Grenada', 'Guyana', 'Haiti', 'Jamaica', 'Saint Kitts and Nevis',
  'Saint Lucia', 'Saint Vincent and the Grenadines', 'Suriname', 'Trinidad and Tobago',
  // ESA / EAC
  'Kenya', 'Uganda', 'Rwanda', 'Burundi', 'Tanzania', 'Malawi', 'Zambia', 'Zimbabwe',
  'Mauritius', 'Seychelles', 'Comoros', 'Madagascar',
  // West Africa & other EPA partners
  'Ghana', "Côte d'Ivoire", 'Ivory Coast', 'Cameroon', 'Egypt', 'Morocco', 'Tunisia',
  'Jordan', 'Palestine', 'State of Palestine',
  // Pacific
  'Fiji', 'Papua New Guinea', 'Samoa', 'Solomon Islands', 'Tonga', 'Vanuatu', 'Kiribati',
  'Tuvalu', 'Nauru', 'Micronesia',
];

/** UK DCTS (Developing Countries Trading Scheme) tiers. */
const DCTS_TIER1 = [
  'Afghanistan', 'Angola', 'Bangladesh', 'Benin', 'Burkina Faso', 'Burundi', 'Cambodia',
  'Central African Republic', 'Chad', 'Comoros', 'Democratic Republic of the Congo',
  'Djibouti', 'Eritrea', 'Ethiopia', 'Gambia', 'Guinea', 'Guinea-Bissau', 'Haiti',
  'Kiribati', 'Laos', 'Lesotho', 'Liberia', 'Madagascar', 'Malawi', 'Mali',
  'Mauritania', 'Mozambique', 'Myanmar', 'Nepal', 'Niger', 'Rwanda', 'Sao Tome and Principe',
  'Senegal', 'Sierra Leone', 'Solomon Islands', 'Somalia', 'South Sudan', 'Sudan',
  'Syria', 'Timor-Leste', 'Togo', 'Tuvalu', 'Uganda', 'United Republic of Tanzania',
  'Vanuatu', 'Yemen', 'Zambia',
];

const DCTS_TIER2 = [
  'Armenia', 'Bhutan', 'Bolivia', 'Cape Verde', 'Congo', 'Egypt', 'El Salvador',
  'Eswatini', 'Ghana', 'Guatemala', 'Honduras', 'India', 'Indonesia', 'Kenya',
  'Micronesia', 'Mongolia', 'Morocco', 'Nicaragua', 'Nigeria', 'Pakistan',
  'Papua New Guinea', 'Philippines', 'Samoa', 'Sri Lanka', 'Tajikistan', 'Tonga',
  'Tunisia', 'Ukraine', 'Uzbekistan', 'Vietnam', 'Zimbabwe', "Côte d'Ivoire",
  'Ivory Coast', 'Cameroon', 'Jordan', 'Palestine', 'State of Palestine',
];

const DCTS_TIER3 = [
  'Algeria', 'Azerbaijan', 'Belarus', 'Botswana', 'Brazil', 'China', 'Colombia',
  'Costa Rica', 'Cuba', 'Dominica', 'Dominican Republic', 'Ecuador', 'Fiji', 'Gabon',
  'Georgia', 'Grenada', 'Guyana', 'Jamaica', 'Kazakhstan', 'Malaysia', 'Mauritius',
  'Mexico', 'Moldova', 'Namibia', 'Nauru', 'North Macedonia', 'Paraguay', 'Peru',
  'Saint Lucia', 'Saint Vincent and the Grenadines', 'South Africa', 'Suriname',
  'Thailand', 'Trinidad and Tobago', 'Turkey', 'Turkmenistan', 'Ukraine', 'Uruguay',
  'Venezuela', 'Vietnam',
];

const find = (list: string[], country: string) =>
  list.some((c) => c.toLowerCase() === country.toLowerCase());

/** EFTA / UK bilateral partners. */
const EFTA = ['Iceland', 'Liechtenstein', 'Norway', 'Switzerland'];


/** Resolve the UK trade regime for a country. Unknown → MFN (fail-closed). */
export function resolveOrigin(country: string): OriginResolution {
  const c = (country ?? '').trim();
  if (!c) {
    return {
      country: c,
      regime: 'mfn_non_preferential',
      statement: 'MFN — Non-preferential (UK Global Tariff)',
      preferential: false,
    };
  }
  if (find(EU_27, c)) {
    return {
      country: c,
      regime: 'uk_eu_tca',
      statement: `Origin: ${c} — UK–EU Trade & Cooperation Agreement`,
      preferential: true,
    };
  }
  if (find(CPTPP, c)) {
    return {
      country: c,
      regime: 'cptpp',
      statement: `Origin: ${c} — CPTPP preferential rate`,
      preferential: true,
    };
  }
  if (find(EFTA, c)) {
    return {
      country: c,
      regime: 'efta',
      statement: `Origin: ${c} — EFTA / UK bilateral agreement`,
      preferential: true,
    };
  }
  if (find(EPA_COUNTRIES, c)) {
    return {
      country: c,
      regime: 'uk_epa',
      statement: `Origin: ${c} — UK Economic Partnership Agreement`,
      preferential: true,
    };
  }
  if (find(DCTS_TIER1, c)) {
    return {
      country: c,
      regime: 'dcts_tier1',
      statement: `Origin: ${c} — UK DCTS Tier 1 (LDC) preferential rate`,
      preferential: true,
    };
  }
  if (find(DCTS_TIER2, c)) {
    return {
      country: c,
      regime: 'dcts_tier2',
      statement: `Origin: ${c} — UK DCTS Tier 2 preferential rate`,
      preferential: true,
    };
  }
  if (find(DCTS_TIER3, c)) {
    return {
      country: c,
      regime: 'dcts_tier3',
      statement: `Origin: ${c} — UK DCTS Tier 3 preferential rate`,
      preferential: true,
    };
  }
  return {
    country: c,
    regime: 'mfn_non_preferential',
    statement: `Origin: ${c} — MFN (UK Global Tariff), non-preferential`,
    preferential: false,
  };
}
