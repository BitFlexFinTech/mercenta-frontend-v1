/**
 * §CORRECTION (2026-12-12) — THE ONE OWNER OF THE PUBLIC FOOTER BADGES.
 *
 * WHY THIS FILE EXISTS (owner instruction, verbatim): "Make one shared list owned in one
 * place, used by both the server seed and the browser fallback, with a matching date stamp.
 * Keep the carrier partner badge as an item, and report what state it is in (disabled or
 * enabled) without changing it."
 *
 * THE DEFECT IT REMOVES. The same eight badges were declared TWICE and had already DRIFTED:
 *   · `server/footerBadgesSeed.ts → createInitialFooterBadges()` held 8 rows, stamped `now`;
 *   · `src/lib/api/platformClient.ts → DEFAULT_PUBLIC_FOOTER_BADGES` held 7 — the client
 *     fallback was MISSING `badge-dhl-express` — stamped a fixed '2026-11-29T00:00:00Z'.
 * So when the badge API was unavailable the public footer rendered a DIFFERENT badge set
 * from the one the server seeds, and the two disagreed on when it was last changed.
 *
 * THIS MODULE IMPORTS NOTHING. That is deliberate: the plain-node Express server reads it
 * with no `@/` alias (the same rule that makes `shippingCommercial.ts` one owner), and the
 * browser reads it through the alias. One list, two runtimes, no copy to drift.
 *
 * `scripts/validate-footer-badges-ssot.mjs` FAILS if either runtime declares its own list
 * again, if the date stamp is not the same constant, or if the carrier badge's state changes
 * without this file changing.
 */

export type FooterBadgeCategory = 'partner_logo' | 'uk_compliance';

/* §CORRECTION (2026-12-12) — THE COMPANY NUMBER AND THE VAT NUMBER ARE NOT RETYPED HERE.
   They are owned by `src/config/company.ts`. Before this, the badge seed hardcoded
   '17457777' and 'GB532445309' in TWO files; the badge text is now DERIVED from the one
   owner, which is what `scripts/validate-single-source-of-truth.mjs` requires.
   The import is RELATIVE and extension-bearing so plain `node` (the production start path)
   can resolve it without an alias. */
import { COMPANY_REGISTRATION, COMPANY_TAX_REGISTRATION } from './company.ts';

export type FooterBadgeArtworkVariant =
  | 'enterprise_nation'
  | 'btn'
  | 'sme_climate'
  | 'race_to_zero'
  | 'dhl_express'
  | 'companies_house'
  | 'hmrc_vat'
  | 'hmrc_awrs'
  | 'custom';

export interface FooterBadgeRecord {
  id: string;
  slug: string;
  category: FooterBadgeCategory;
  artworkVariant: FooterBadgeArtworkVariant;
  title: string;
  detail: string;
  subLabel?: string;
  statusPill?: string;
  linkUrl?: string;
  customArtworkUrl?: string;
  enabled: boolean;
  sortOrder: number;
  updatedAt: string;
}

/**
 * THE ONE DATE STAMP. Both runtimes stamp the seed from THIS constant, so a badge set can
 * never again say two different things about when it last changed.
 */
export const FOOTER_BADGES_UPDATED_AT = '2026-11-29T00:00:00Z';

const T = FOOTER_BADGES_UPDATED_AT;

/**
 * THE LIST. Group A is the official partner / membership logos; Group B is the UK
 * corporate and regulatory compliance badges.
 *
 * THE CARRIER PARTNER BADGE (`badge-dhl-express`) IS KEPT AS AN ITEM AND ITS STATE IS
 * UNCHANGED: `enabled: false`. The owner's instruction was to ignore the earlier idea of
 * retiring it and to REPORT its state rather than change it. It is therefore present,
 * disabled, and sortOrder 5 — and a future session that flips it has to change this file,
 * which the drift gate will surface.
 */
export const PUBLIC_FOOTER_BADGES: readonly FooterBadgeRecord[] = [
  {
    id: 'badge-enterprise-nation',
    slug: 'enterprise-nation',
    category: 'partner_logo',
    artworkVariant: 'enterprise_nation',
    title: 'Enterprise Nation',
    detail: 'Enterprise Nation Member',
    subLabel: 'UK Small Business Network',
    linkUrl: 'https://www.enterprisenation.com/',
    enabled: true,
    sortOrder: 1,
    updatedAt: T,
  },
  {
    id: 'badge-btn',
    slug: 'beverage-trade-network',
    category: 'partner_logo',
    artworkVariant: 'btn',
    title: 'Beverage Trade Network',
    detail: 'Beverage Trade Network Member',
    subLabel: 'Global Drinks Distribution',
    linkUrl: 'https://www.beveragetradenetwork.com/',
    enabled: true,
    sortOrder: 2,
    updatedAt: T,
  },
  {
    id: 'badge-sme-climate-hub',
    slug: 'sme-climate-hub',
    category: 'partner_logo',
    artworkVariant: 'sme_climate',
    title: 'SME Climate Hub',
    detail: 'SME Climate Hub Committed',
    subLabel: 'Operational Net-Zero Pledge',
    linkUrl: 'https://smeclimatehub.org/',
    enabled: true,
    sortOrder: 3,
    updatedAt: T,
  },
  {
    id: 'badge-race-to-zero',
    slug: 'un-race-to-zero',
    category: 'partner_logo',
    artworkVariant: 'race_to_zero',
    title: 'UN Race to Zero',
    detail: 'UN Race to Zero Partner',
    subLabel: 'Global Climate Campaign',
    linkUrl: 'https://racetozero.unfccc.int/',
    enabled: true,
    sortOrder: 4,
    updatedAt: T,
  },
  {
    /* THE CARRIER PARTNER BADGE — KEPT, and DISABLED. State unchanged by this session. */
    id: 'badge-dhl-express',
    slug: 'dhl-express',
    category: 'partner_logo',
    artworkVariant: 'dhl_express',
    title: 'DHL Express',
    detail: 'DHL Express Logistics Carrier',
    subLabel: 'Cross-Border Carrier Integration',
    linkUrl: 'https://www.dhl.com/gb-en/home/express.html',
    enabled: false,
    sortOrder: 5,
    updatedAt: T,
  },
  {
    id: 'badge-companies-house',
    slug: 'companies-house-registered',
    category: 'uk_compliance',
    artworkVariant: 'companies_house',
    title: 'COMPANIES HOUSE REGISTERED',
    detail: 'Company No. ' + COMPANY_REGISTRATION.companyNumber,
    subLabel: 'Registered in England & Wales',
    linkUrl: 'https://find-and-update.company-information.service.gov.uk/company/' + COMPANY_REGISTRATION.companyNumber,
    enabled: true,
    sortOrder: 6,
    updatedAt: T,
  },
  {
    id: 'badge-hmrc-vat',
    slug: 'hmrc-uk-vat-registered',
    category: 'uk_compliance',
    artworkVariant: 'hmrc_vat',
    title: 'HMRC UK VAT REGISTERED',
    detail: 'VAT No. ' + COMPANY_TAX_REGISTRATION.vatNumber,
    subLabel: 'United Kingdom VAT Record',
    enabled: true,
    sortOrder: 7,
    updatedAt: T,
  },
  {
    id: 'badge-hmrc-awrs',
    slug: 'hmrc-awrs-compliance',
    category: 'uk_compliance',
    artworkVariant: 'hmrc_awrs',
    title: 'HMRC AWRS COMPLIANCE',
    detail: 'Alcohol Wholesaler Registration Scheme',
    statusPill: 'Application Pending / Reserved',
    enabled: true,
    sortOrder: 8,
    updatedAt: T,
  },
];

/**
 * A COPY, sorted, for a runtime that then MUTATES its own state (the server seed is stored
 * and edited). Returning the shared array itself would let one runtime's edit leak into the
 * other's view of the seed.
 */
export function createInitialFooterBadges(): FooterBadgeRecord[] {
  return PUBLIC_FOOTER_BADGES.map((b) => ({ ...b })).sort((a, b) => a.sortOrder - b.sortOrder);
}
