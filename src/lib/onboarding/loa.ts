/**
 * §MILESTONE A — FORMAL AMAZON UK LETTER OF AUTHORISATION (LOA) GENERATOR.
 *
 * Builds the A4 Amazon UK LOA addressed to Amazon EU S.à r.l. with Mercenta's
 * statutory identity, the brand's details, and a SHA-256 integrity stamp so the
 * signed document is cryptographically pinable. Pure + deterministic: the same
 * inputs always produce the same digest. Used by onboarding Step 7 and synced
 * to Documents & E-Sign.
 */
import { COMPANY_REGISTRATION, COMPANY_TAX_REGISTRATION } from '@/config/company';

export interface LoaInput {
  brandName: string;
  brandLegalEntity: string;
  brandAddress: string;
  brandCountry: string;
  brandVatNumber?: string;
  signatoryName: string;
  signatoryTitle?: string;
  dateIso: string;
  /** The brand's hero-SKU list rendered into the LOA (names + EAN-13s). */
  skus?: Array<{ name: string; ean13: string }>;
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
};

/** Amazon EU S.à r.l. — the addressee for Amazon UK Vendor Central. */
export const AMAZON_EU_ADDRESSEE = 'Amazon EU S.à r.l., 1 Principal Place, Worship Street, London EC2A 2FA, United Kingdom';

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

  const text = [
    `LETTER OF AUTHORISATION — AMAZON UK VENDOR CENTRAL (1P)`,
    ``,
    `Date: ${input.dateIso}`,
    ``,
    `To: ${AMAZON_EU_ADDRESSEE}`,
    ``,
    `Re: Authorisation for ${MERCENTA_BLOCK.legalName} to act for ${input.brandLegalEntity} (${input.brandName})`,
    ``,
    `1. The undersigned, ${input.signatoryName}${input.signatoryTitle ? `, ${input.signatoryTitle}` : ''}, duly authorised by ${input.brandLegalEntity} (${input.brandName}), ${input.brandAddress}, ${input.brandCountry}, hereby authorises ${MERCENTA_BLOCK.legalName}, company number ${MERCENTA_BLOCK.companyNumber}, registered office ${MERCENTA_BLOCK.registeredOffice}, UK VAT ${MERCENTA_BLOCK.vatNumber}, UK EORI ${MERCENTA_BLOCK.eoriNumber}, to act as Amazon UK 1P Vendor of Record and UK Importer of Record for the above brand, including listing, purchase order management, fulfilment routing and customs declaration for the products below.`,
    ``,
    `2. Products covered by this authorisation:`,
    skuLines,
    ``,
    `3. This authorisation is given in support of the Mercenta–brand distribution agreement and remains in force until revoked in writing.`,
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
    '<div style="border-top:4px solid #FF6A00;padding-top:16px">',
    '<div style="font-size:11px;letter-spacing:0.12em;color:#FF6A00;font-weight:700;text-transform:uppercase">MERCENTA PARTNERS LTD</div>',
    `<h1 style="font-size:20px;margin:8px 0 4px;color:#000">Letter of Authorisation — Amazon UK Vendor Central (1P)</h1>`,
    `<div style="font-size:12px;color:#71717a">Date: ${esc(input.dateIso)}</div>`,
    '</div>',
    '<div style="margin-top:20px;font-size:12px;line-height:1.6">',
    `<p><strong>To:</strong> ${esc(AMAZON_EU_ADDRESSEE)}</p>`,
    `<p><strong>Re:</strong> Authorisation for ${esc(MERCENTA_BLOCK.legalName)} to act for ${esc(input.brandLegalEntity)} (${esc(input.brandName)})</p>`,
    `<p>1. The undersigned, <strong>${esc(input.signatoryName)}${input.signatoryTitle ? `, ${esc(input.signatoryTitle)}` : ''}</strong>, duly authorised by ${esc(input.brandLegalEntity)} (${esc(input.brandName)}), ${esc(input.brandAddress)}, ${esc(input.brandCountry)}, hereby authorises <strong>${esc(MERCENTA_BLOCK.legalName)}</strong>, company number ${esc(MERCENTA_BLOCK.companyNumber)}, registered office ${esc(MERCENTA_BLOCK.registeredOffice)}, UK VAT ${esc(MERCENTA_BLOCK.vatNumber)}, UK EORI ${esc(MERCENTA_BLOCK.eoriNumber)}, to act as Amazon UK 1P Vendor of Record and UK Importer of Record for the above brand.</p>`,
    '<p>2. Products covered by this authorisation:</p>',
    `<ul style="margin:0;padding-left:20px">${
      input.skus && input.skus.length > 0
        ? input.skus.map((s) => `<li>${esc(s.name)} (EAN-13 ${esc(s.ean13)})</li>`).join('')
        : '<li>Hero SKUs to be confirmed before first PO</li>'
    }</ul>`,
    '<p>3. This authorisation is given in support of the Mercenta–brand distribution agreement and remains in force until revoked in writing.</p>',
    '</div>',
    '<div style="margin-top:28px;border-top:1px solid #e4e4e7;padding-top:16px;font-size:12px">',
    '<div>Signed: ______________________________</div>',
    `<div style="margin-top:8px">Name: <strong>${esc(input.signatoryName)}</strong></div>`,
    `<div style="margin-top:4px">For and on behalf of: ${esc(input.brandLegalEntity)} (${esc(input.brandName)})</div>`,
    `</div>`,
    `<div style="margin-top:24px;font-size:11px;font-family:monospace;color:#52525b">SHA-256: ${sha256}</div>`,
    '</div>',
  ].join('\n');

  return { html, text, sha256 };
}
