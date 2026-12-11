/**
 * INTERNAL MERCENTA PARTNERS VaaS & ONBOARDING AGREEMENT generator.
 *
 * This is the SEPARATE commercial document to the clean Amazon LOA. It carries
 * all pricing/commercial/IP clauses: £1,500 one-off launch, the committed
 * Monthly Amazon Ads media budget (managed via Mercenta Ads Manager), and the
 * ongoing retainer + revenue share. Signed in the SAME onboarding step as the
 * Amazon LOA (one signature, no extra checkboxes). Pure + deterministic.
 * The retainer and success-fee % (numbers the Founder has not yet named) are
 * explicit "[To be confirmed]" placeholders - nothing is fabricated.
 */
import { COMPANY_REGISTRATION, COMPANY_LEGAL_NAME_UPPER, COMPANY_PUBLIC_CONTACT } from '@/config/company';

export type MonthlyAdBudgetTier = 'launch_1000' | 'growth_2500' | 'scale_5000';

export const MONTHLY_AD_TIERS: Record<MonthlyAdBudgetTier, { label: string; amountLabel: string }> = {
  launch_1000: { label: 'Launch Tier', amountLabel: '£1,000/mo' },
  growth_2500: { label: 'Growth Tier', amountLabel: '£2,500/mo' },
  scale_5000: { label: 'Scale Tier', amountLabel: '£5,000+/mo' },
};

export interface VaaSAgreementInput {
  brandLegalEntity: string;
  brandName: string;
  brandAddress: string;
  signatoryName: string;
  signatoryTitle?: string;
  dateIso: string;
  monthlyAdBudgetTier: MonthlyAdBudgetTier;
  enrolledCategories: string[];
}

const MERCENTA = {
  legalName: COMPANY_REGISTRATION.legalName,
  companyNumber: COMPANY_REGISTRATION.companyNumber,
  registeredOffice: COMPANY_REGISTRATION.registrar.registeredOfficeAddress ?? '',
  email: COMPANY_PUBLIC_CONTACT.adminEmail,
};

export function buildVaaSAgreementText(input: VaaSAgreementInput): string {
  const tier = MONTHLY_AD_TIERS[input.monthlyAdBudgetTier];
  return [
    `MERCENTA PARTNERS VaaS & ONBOARDING AGREEMENT`,
    ``,
    `Date: ${input.dateIso}`,
    ``,
    `Between ${MERCENTA.legalName} (company no. ${MERCENTA.companyNumber}, ${MERCENTA.registeredOffice}, email ${MERCENTA.email}) ("Mercenta") and ${input.brandLegalEntity}, ${input.brandAddress} ("Brand Owner").`,
    ``,
    `1. SCOPE OF SERVICES (1P VaaS)`,
    `Mercenta operates the Brand Owner's products through Amazon UK 1P Vendor Central as retail-channel distributor, Brand Registry agent, and manager of the Amazon UK Storefront and A+ Content, across the enrolled categories: ${input.enrolledCategories.join(', ')}.`,
    ``,
    `2. UK TRADE MARK FILING & UK ADDRESS FOR SERVICE`,
    `Brand Owner authorises Mercenta to file, prosecute and administer a UKIPO trade mark application in the Brand Owner's sole legal name and act as its UK Address for Service, with the single-class UKIPO filing fee included in the £1,500 launch package. Brand Owner retains 100% legal ownership of the trade mark at all times.`,
    ``,
    `3. UK RETAIL CHANNEL & VaaS INFRASTRUCTURE LAUNCH FEE (£1,500 ONE-OFF)`,
    `Mercenta delivers the launch infrastructure comprising: Custom Amazon UK Brand Storefront; A+ Content for up to 5 ASINs plus Brand Story; Amazon Brand Registry enrollment support; 1P Vendor Central onboarding; UKIPO trademark filing if needed (clause 2); and Mercenta Ads Manager setup. The one-off launch fee is £1,500 and is the only launch charge.`,
    ``,
    `4. ONGOING VaaS & ADS MANAGEMENT RETAINER + PERFORMANCE REVENUE SHARE`,
    `A clear Commercial Schedule (below) summarises the ongoing monthly Mercenta VaaS/Ads management retainer and the percentage-of-revenue success fee on UK wholesale sell-through.`,
    ``,
    `5. COMMITTED MONTHLY AMAZON ADS MEDIA BUDGET`,
    `The Brand Owner commits a Monthly Amazon Ads Media Budget of ${tier.amountLabel} (${tier.label}), which Mercenta deploys and optimises on the Brand Owner's behalf via the Amazon Ads API / Mercenta Ads Manager to drive ranking and repeat 1P Purchase Orders.`,
    ``,
    `6. COMPLIANCE, DATA & AUDIT`,
    `Mercenta keeps auditable KYC/AML and UK compliance records and provides aggregated reporting to institutional / export-programme stakeholders.`,
    ``,
    `7. TERM & TERMINATION`,
    `This agreement continues until terminated in writing. On termination, the Brand Owner retains 100% ownership of its trade mark, brand and data.`,
    ``,
    `8. COMMERCIAL SCHEDULE`,
    `- One-off UK Retail Channel & VaaS Launch Fee: £1,500`,
    `- Committed Monthly Amazon Ads Media Budget (managed via Mercenta Ads Manager): ${tier.amountLabel} (${tier.label})`,
    `- Ongoing monthly VaaS/Ads management retainer: [To be confirmed]`,
    `- Performance revenue share (% of UK wholesale sell-through): [To be confirmed]`,
    ``,
    `Signed: ______________________________`,
    `Name: ${input.signatoryName}${input.signatoryTitle ? `, ${input.signatoryTitle}` : ''}`,
    `For and on behalf of: ${input.brandLegalEntity}`,
  ].join('\n');
}

export function buildVaaSAgreementHtml(input: VaaSAgreementInput): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return [
    '<div style="max-width:800px;margin:0 auto;background:#ffffff;color:#18181b;font-family:Arial,Helvetica,sans-serif;padding:40px;border:1px solid #e4e4e7">',
    `<div style="border-top:4px solid #FF6A00;padding-top:16px"><div style="font-size:11px;letter-spacing:0.12em;color:#FF6A00;font-weight:700;text-transform:uppercase">${COMPANY_LEGAL_NAME_UPPER}</div>`,
    `<div style="font-size:11px;color:#71717a;margin-top:2px">${esc(MERCENTA.registeredOffice)} &middot; ${esc(MERCENTA.email)}</div></div>`,
    '<h1 style="font-size:20px;margin:18px 0 6px;color:#000">Mercenta Partners VaaS &amp; Onboarding Agreement</h1>',
    '<div style="margin-top:16px;font-size:12px;line-height:1.65;white-space:pre-wrap">',
    esc(buildVaaSAgreementText(input)),
    '</div>',
    '<div style="font-size:10px;color:#a1a1aa;margin-top:6px;border-top:1px solid #e4e4e7;padding-top:10px">Internal Mercenta commercial &amp; IP agreement. The separate Amazon LOA (no commercial terms) is signed in the same step.</div>',
    '</div>',
  ].join('\n');
}