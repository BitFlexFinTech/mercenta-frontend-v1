/**
 * §MILESTONE A — STEP 6 BUY & RESELL WHOLESALE EXPLAINER (Rosetta VaaS parity).
 *
 * The side-by-side comparison between the STANDARDISED Mercenta Model
 * (Buy & Resell wholesale principal — how Rosetta Brands UK operates) and the
 * traditional Commission/Agency model. Content is declared ONCE here so the
 * onboarding Step 6, the Deal Desk term sheets and the Step 7 Master Agreement
 * all read the same breakdown. Legacy `commission_agent` records remain
 * readable for historical accounts — nothing is deleted.
 */
import { MERCENTA_EORI } from '@/config/customs';

export interface BuyResellComparisonRow {
  dimension: string;
  buyResell: string;
  commission: string;
}

export const BUY_RESELL_EXPLAINER = {
  headline: 'Standardised model: Buy & Resell Wholesale Distribution',
  intro:
    'Mercenta operates like Rosetta Brands UK — a Vendor-as-a-Service principal. ' +
    'Mercenta purchases your stock at an agreed wholesale cost, acts as the ' +
    'Amazon UK 1P Vendor of Record and HMRC Importer of Record, and absorbs ' +
    'Mercenta freight, customs clearance, Amazon compliance and operational overhead ' +
    'within its wholesale spread.',
  rows: [
    {
      dimension: 'Pricing & POs',
      buyResell:
        'Mercenta issues its OWN purchase order to the brand at the agreed wholesale acquisition cost (Ex-Works).',
      commission:
        'The retail channel PO pays Mercenta; Mercenta retains an agreed commission and passes the remainder to the brand.',
    },
    {
      dimension: 'Ownership of channel',
      buyResell:
        `Mercenta owns the Vendor Central 1P relationship, is the Importer of Record (EORI ${MERCENTA_EORI}) and absorbs customs/freight.`,
      commission:
        'Mercenta remains the Vendor of Record, but the brand carries the commercial economics of each retail PO.',
    },
    {
      dimension: 'Chargebacks & deductions',
      buyResell:
        'Handled inside Mercenta\u2019s wholesale spread — the brand is protected from retail-channel deduction noise.',
      commission:
        'Chargebacks and deductions are passed through to the brand\u2019s settlement unless separately indemnified.',
    },
    {
      dimension: 'Settlement cadence',
      buyResell:
        'Predictable settlement on the Mercenta → brand purchase order, once goods are received and invoiced.',
      commission:
        'Settlement follows the retail-channel remittance cycle and any commission clawbacks.',
    },
  ] satisfies BuyResellComparisonRow[],
  note:
    'Legacy Commission/Agency (Model A) records remain readable for historical accounts; new onboarding standardises on Buy & Resell (Model B).',
};

/** The two cards shown side-by-side in Step 6. */
export const BUY_RESELL_VS_COMMISSION = [
  {
    id: 'buy_resell',
    title: 'Buy & Resell Wholesale (standard)',
    accent: 'text-[#FF6A00]',
    bullets: [
      'Mercenta buys stock at agreed wholesale cost (Ex-Works).',
      'Mercenta is Amazon UK 1P Vendor of Record + HMRC Importer of Record.',
      'Mercenta freight, customs and Amazon compliance absorbed in the spread.',
      'Predictable PO-based settlement for the brand.',
    ],
  },
  {
    id: 'commission_agent',
    title: 'Commission / Agency (legacy)',
    accent: 'text-zinc-500',
    bullets: [
      'Retail channel pays Mercenta; Mercenta keeps an agreed commission.',
      'Remainder is the brand\u2019s economic amount per PO.',
      'Chargebacks/deductions passed through unless indemnified.',
      'Kept readable for historical accounts.',
    ],
  },
] as const;
