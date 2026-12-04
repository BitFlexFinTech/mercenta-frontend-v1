/**
 * VENDOR CATEGORY MAPPING - single source of truth for Mercenta's 10 Amazon
 * UK buyer categories (also the brand-onboarding categories), their Amazon
 * Vendor Central codes, and their UKIPO Nice Classes + goods specification.
 *
 * VENDOR CODE RULE: a vendor code is assigned ONLY from the confirmed entries
 * in amazonVendorCodes.ts. A code whose category the Founder has NOT confirmed
 * with the retail channel is NEVER guessed here - Consumer Electronics and
 * Apparel keep vendorCode null. Vendor codes are server / Super-Admin ONLY.
 */
import type { ApprovedCategory } from '@/types';

export interface VendorCategoryMapping {
  label: ApprovedCategory;
  vendorCode: string | null;
  primaryNiceClass: string;
  defaultUkipoSpecification: string;
  unconfirmedCodeNote?: string;
}

export const VENDOR_CATEGORY_MAPPING: readonly VendorCategoryMapping[] = [
{
    label: 'Home',
    vendorCode: 'SURX3',
    primaryNiceClass: '21/24',
    defaultUkipoSpecification:
      'Furniture, household and kitchen textiles, tableware, glassware, bedding and household articles.',
  },
  {
    label: 'Baby',
    vendorCode: '310JT',
    primaryNiceClass: '10/28',
    defaultUkipoSpecification:
      "Babies' and children's feeding bottles, nappies (diapers), prams, pushchairs, toys and infant-care articles.",
  },
  {
    label: 'Office Products',
    vendorCode: '7HGME',
    primaryNiceClass: '16',
    defaultUkipoSpecification:
      'Paper, paperboard and stationery, notebooks, pens, and office or school supplies.',
  },
  {
    label: 'Health & Personal Care',
    vendorCode: 'SV5UD',
    primaryNiceClass: '5',
    defaultUkipoSpecification:
      'Pharmaceutical, sanitary, first-aid and hygienic preparations; cosmetics and toiletries for personal care.',
  },
  {
    label: 'Kitchen',
    vendorCode: '3X0JM',
    primaryNiceClass: '21',
    defaultUkipoSpecification:
      'Household or kitchen utensils and containers, cookware, tableware, glassware and cutlery.',
  },
  {
    label: 'Consumer Electronics',
    vendorCode: null,
    primaryNiceClass: '9',
    defaultUkipoSpecification:
      'Audio, video and telecommunications apparatus, headphones, and digital electronic devices.',
    unconfirmedCodeNote:
      'No confirmed Vendor Central code yet - one of SV5QE / SV76D is a candidate, but linking is BLOCKED until confirmed with the retail channel.',
  },
  {
    label: 'Automotive',
    vendorCode: 'X10KV',
    primaryNiceClass: '12',
    defaultUkipoSpecification:
      'Vehicles, vehicle parts, tyres, and apparatus for locomotion by land.',
  },
  {
    label: 'Grocery',
    vendorCode: 'AP4KM',
    primaryNiceClass: '30',
    defaultUkipoSpecification:
      'Coffee, tea, cocoa, sugar, rice, cereal preparations and foodstuffs of vegetable origin.',
  },
  {
    label: 'Personal Computer',
    vendorCode: 'RWOOY',
    primaryNiceClass: '9',
    defaultUkipoSpecification:
      'Computers, portable automatic data-processing machines, computer hardware and peripherals.',
  },
  {
    label: 'Apparel',
    vendorCode: null,
    primaryNiceClass: '25',
    defaultUkipoSpecification:
      'Clothing, footwear and headgear; garments and apparel for men, women and children.',
    unconfirmedCodeNote:
      'No confirmed Vendor Central code yet - one of SV5QE / SV76D is a candidate, but linking is BLOCKED until confirmed with the retail channel.',
  },
];

/** The commercial mapping for one approved category, or undefined. */
export function vendorCategoryForLabel(label: ApprovedCategory): VendorCategoryMapping | undefined {
  return VENDOR_CATEGORY_MAPPING.find((c) => c.label === label);
}

/**
 * The safe, public-facing category profile (label + Nice Class + specification) -
 * NEVER carries a vendor code. Brand/public surfaces must use this, not the raw
 * mapping, so a code can never leak to the browser.
 */
export function publicCategoryProfile(label: ApprovedCategory) {
  const m = vendorCategoryForLabel(label);
  if (!m) return null;
  const { vendorCode: _code, unconfirmedCodeNote: _note, ...publicView } = m;
  return publicView;
}
