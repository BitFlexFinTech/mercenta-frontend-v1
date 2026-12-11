/**
 * §MILESTONE A — FORMAL AMAZON UK LETTER OF AUTHORISATION (LOA) GENERATOR.
 *
 * Builds the A4 Amazon UK LOA addressed to Amazon EU S.à r.l. with Mercenta's
 * statutory identity, the brand's details, and a SHA-256 integrity stamp so the
 * signed document is cryptographically pinable. Pure + deterministic: the same
 * inputs always produce the same digest. Used by onboarding Step 7 and synced
 * to Documents & E-Sign.
 */
import { COMPANY_REGISTRATION, COMPANY_TAX_REGISTRATION, COMPANY_LEGAL_NAME_UPPER, COMPANY_PUBLIC_CONTACT } from '@/config/company';

export interface LoaInput {
  brandName: string;
  brandLegalEntity: string;
  brandAddress: string;
  brandCountry: string;
  brandCompanyNumber?: string;
  brandEmail?: string;
  brandVatNumber?: string;
  /** Corporate letterhead logo (data URL) rendered at the top of the PDF. */
  brandLogoDataUrl?: string;
  signatoryName: string;
  signatoryTitle?: string;
  dateIso: string;
  /** The brand's hero-SKU list rendered into the LOA (names + EAN-13s). */
  skus?: Array<{ name: string; ean13: string }>;
  /** Trademark word mark (for the TM field). */
  trademarkWordMark?: string;
  /** Registered or application number, when one exists. */
  trademarkNumber?: string;
  /** Jurisdiction, e.g. UKIPO / USPTO / EUIPO. */
  trademarkJurisdiction?: string;
  /** True when a UKIPO application is pending (filed via Mercenta as authorised rep). */
  trademarkPending?: boolean;
}

export interface LoaDocument {
  /** The full A4 letter as printable HTML (white background, zinc text). */
  html: string;
  /** The exact wording of the letter (plain text for audit). */
  text: string;
  /** SHA-256 of the letter text — the integrity stamp. */
  sha256: string;
}

/** Mercenta's statutory block — read from the SSOT, never hardcoded here. */
const MERCENTA_BLOCK = {
  legalName: COMPANY_REGISTRATION.legalName,
  companyNumber: COMPANY_REGISTRATION.companyNumber,
  registeredOffice: COMPANY_REGISTRATION.registrar.registeredOfficeAddress ?? '',
  vatNumber: COMPANY_TAX_REGISTRATION.vatNumber,
  eoriNumber: COMPANY_TAX_REGISTRATION.eoriNumber,
  email: COMPANY_PUBLIC_CONTACT.adminEmail,
};

/** Amazon EU S.à r.l. — the addressee for Amazon UK Vendor Central. */
export const AMAZON_EU_ADDRESSEE = 'Amazon EU S.à r.l., 1 Principal Place, Worship Street, London EC2A 2FA, United Kingdom';

/** Amazon Brand Registry — the addressee for Registered Agent / Administrator authority. */
export const AMAZON_BRAND_REGISTRY_ADDRESSEE =
  'Amazon Brand Registry & Amazon EU/UK Vendor Central Team';

/** Deterministic SHA-256 (FIPS 180-4) of a UTF-8 string. */
export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildAmazonUkLoa(input: LoaInput): Promise<LoaDocument> {
  const skuLines =
    input.skus && input.skus.length > 0
      ? input.skus.map((s) => `  - ${s.name} (EAN-13 ${s.ean13})`).join('\n')
      : '  - (Hero SKUs to be confirmed before first PO)';

  const trademarkLine = input.trademarkNumber
    ? `the trade mark "${input.trademarkWordMark ?? input.brandName}", number ${input.trademarkNumber} (${input.trademarkJurisdiction ?? 'registered office jurisdiction'})`
    : input.trademarkPending
      ? `a UKIPO trade mark application for "${input.trademarkWordMark ?? input.brandName}" (UKIPO Application Pending — Filed via Authorized Representative)`
      : `the trade mark "${input.trademarkWordMark ?? input.brandName}" (registration details to be confirmed)`;

  const text = [
    `LETTER OF AUTHORISATION — AMAZON UK VENDOR CENTRAL (1P) & BRAND REGISTRY`,
    ``,
    `Date: ${input.dateIso}`,
    ``,
    `To: ${AMAZON_BRAND_REGISTRY_ADDRESSEE}, ${AMAZON_EU_ADDRESSEE}`,
    ``,
    `Re: Authorisation for ${MERCENTA_BLOCK.legalName} to act as UK 1P Vendor-Central distributor, Brand Registry Registered Agent/Administrator and Storefront/A+ manager for ${input.brandLegalEntity} (${input.brandName})`,
    ``,
    `1. The undersigned, ${input.signatoryName}${input.signatoryTitle ? `, ${input.signatoryTitle}` : ''}, duly authorised by ${input.brandLegalEntity} (${input.brandName}), ${input.brandAddress}, ${input.brandCountry}${input.brandCompanyNumber ? `, company number ${input.brandCompanyNumber}` : ''}${input.brandEmail ? `, email ${input.brandEmail}` : ''}, hereby authorises ${MERCENTA_BLOCK.legalName}, company number ${MERCENTA_BLOCK.companyNumber}, registered office ${MERCENTA_BLOCK.registeredOffice}, UK VAT ${MERCENTA_BLOCK.vatNumber}, UK EORI ${MERCENTA_BLOCK.eoriNumber}, email ${MERCENTA_BLOCK.email}, to:`,
    `   (a) act as the Brand Owner's 1P UK Vendor Central distributor and UK Importer of Record;`,
    `   (b) act as the Brand Owner's Registered Agent / Administrator in Amazon Brand Registry; and`,
    `   (c) manage the Brand Owner's Amazon UK Storefront and A+ Content.`,
    ``,
    `2. The Brand Owner's trade mark: ${trademarkLine}.`,
    ``,
    `3. Products covered by this authorisation:`,
    skuLines,
    ``,
    `4. This authorisation is given solely for retail-channel operations on Amazon.co.uk via 1P Vendor Central and Amazon Brand Registry. It is confined to operational authorisation and does not set out any commercial terms; the parties' commercial arrangements are recorded in a separate written agreement between them. This authorisation remains in force until revoked in writing.`,
    ``,
    `Signed: ______________________________`,
    `Name: ${input.signatoryName}`,
    `For and on behalf of: ${input.brandLegalEntity} (${input.brandName})`,
  ].join('\n');

  const sha256 = await sha256Hex(text);
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const html = [
    '<div style="max-width:800px;margin:0 auto;background:#ffffff;color:#18181b;font-family:Arial,Helvetica,sans-serif;padding:40px;border:1px solid #e4e4e7">',
    input.brandLogoDataUrl
      ? `<img src="${input.brandLogoDataUrl}" alt="${esc(input.brandName)} corporate logo" style="max-height:80px;max-width:220px;margin:0 0 20px;display:block" />`
      : '',
    '<div style="border-top:4px solid #FF6A00;padding-top:16px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">',
    `<div><div style="font-size:11px;letter-spacing:0.12em;color:#FF6A00;font-weight:700;text-transform:uppercase">${COMPANY_LEGAL_NAME_UPPER}</div>`,
    `<div style="font-size:11px;color:#71717a;margin-top:2px">${esc(MERCENTA_BLOCK.registeredOffice)} &middot; ${esc(MERCENTA_BLOCK.email)}</div></div>`,
    '</div>',
    `<h1 style="font-size:20px;margin:18px 0 6px;color:#000">Letter of Authorisation &mdash; Amazon UK Vendor Central (1P) &amp; Brand Registry</h1>`,
    '<div style="font-size:12px;color:#71717a">Date: ' + esc(input.dateIso) + '</div>',
    '<div style="margin-top:18px;font-size:12px;line-height:1.65;white-space:pre-wrap">',
    esc(text),
    '</div>',
    '<div style="margin-top:20px;font-size:11px;color:#71717a;border-top:1px solid #e4e4e7;padding-top:12px">SHA-256: ' + sha256 + '</div>',
    '<div style="font-size:10px;color:#a1a1aa;margin-top:6px">This is the clean operational Amazon LOA. Commercial terms are set out only in the separate Mercenta Partners VaaS &amp; Onboarding Agreement.</div>',
    '</div>',
  ].join('\n');

  return { html, text, sha256 };
}
