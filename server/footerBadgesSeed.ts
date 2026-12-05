export type FooterBadgeCategory = 'partner_logo' | 'uk_compliance';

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

export function sanitizeBadgeLinkUrl(raw: unknown): { ok: true; value?: string; error?: never } | { ok: false; error: string; value?: never } {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'string') return { ok: false, error: 'LINK_URL_MUST_BE_STRING' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 500) return { ok: false, error: 'LINK_URL_TOO_LONG' };

  // Allow safe relative paths (not protocol-relative //)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { ok: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'INVALID_LINK_PROTOCOL — Only https://, http://, or relative / URLs are permitted.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'INVALID_LINK_URL — Must be a valid https://, http://, or / path.' };
  }
}

const DISALLOWED_SVG_PATTERN =
  /<\s*(script|foreignobject|iframe|object|embed|meta|link|base)\b|\son[a-z]+\s*=|javascript\s*:|vbscript\s*:|data\s*:\s*text\/html/i;

export function sanitizeBadgeArtwork(raw: unknown): { ok: true; value?: string; error?: never } | { ok: false; error: string; value?: never } {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'string') return { ok: false, error: 'ARTWORK_MUST_BE_STRING' };
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 90_000) {
    return { ok: false, error: 'ARTWORK_TOO_LARGE — Maximum 90KB for inline SVG or data URI.' };
  }

  // Raw inline SVG pasted or uploaded -> validate strictly and encode as safe non-executable image data URI
  if (trimmed.startsWith('<svg') || trimmed.startsWith('<?xml')) {
    const svgStart = trimmed.indexOf('<svg');
    if (svgStart === -1 || !/<\/svg\s*>\s*$/i.test(trimmed)) {
      return { ok: false, error: 'INVALID_SVG_MARKUP — Must be a complete <svg>...</svg> element.' };
    }
    const svgSlice = trimmed.slice(svgStart);
    if (DISALLOWED_SVG_PATTERN.test(svgSlice)) {
      return {
        ok: false,
        error: 'UNSAFE_SVG_CONTENT — Scripts, foreignObject, and inline event handlers are prohibited.',
      };
    }
    const encoded = Buffer.from(svgSlice, 'utf8').toString('base64');
    return { ok: true, value: `data:image/svg+xml;base64,${encoded}` };
  }

  // Safe raster or sanitized SVG image data URI
  if (trimmed.startsWith('data:')) {
    const allowedPrefix = /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i;
    if (!allowedPrefix.test(trimmed)) {
      return {
        ok: false,
        error: 'UNSUPPORTED_IMAGE_DATA_URI — Only base64 png, jpeg, webp, or svg+xml image data URIs are allowed.',
      };
    }
    if (/^data:image\/svg\+xml;base64,/i.test(trimmed)) {
      const b64 = trimmed.split(',')[1] ?? '';
      const decoded = Buffer.from(b64, 'base64').toString('utf8');
      if (DISALLOWED_SVG_PATTERN.test(decoded)) {
        return {
          ok: false,
          error: 'UNSAFE_SVG_CONTENT — Scripts, foreignObject, and inline event handlers are prohibited.',
        };
      }
    }
    return { ok: true, value: trimmed };
  }

  // Standard URL (https://, http://, or relative /path)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return { ok: true, value: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'INVALID_ARTWORK_PROTOCOL — Use https://, http://, /, or an SVG/image upload.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'INVALID_ARTWORK_URL' };
  }
}

export function createInitialFooterBadges(): FooterBadgeRecord[] {
  const now = '2026-11-29T00:00:00Z';
  return [
    // Group A — Official Partner & Membership Logos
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
      updatedAt: now,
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
      updatedAt: now,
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
      updatedAt: now,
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
      updatedAt: now,
    },
    {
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
      updatedAt: now,
    },

    // Group B — UK Corporate & Regulatory Compliance Badges
    {
      id: 'badge-companies-house',
      slug: 'companies-house-registered',
      category: 'uk_compliance',
      artworkVariant: 'companies_house',
      title: 'COMPANIES HOUSE REGISTERED',
      detail: 'Company No. 17457777',
      subLabel: 'Registered in England & Wales',
      linkUrl: 'https://find-and-update.company-information.service.gov.uk/company/17457777',
      enabled: true,
      sortOrder: 6,
      updatedAt: now,
    },
    {
      id: 'badge-hmrc-vat',
      slug: 'hmrc-uk-vat-registered',
      category: 'uk_compliance',
      artworkVariant: 'hmrc_vat',
      title: 'HMRC UK VAT REGISTERED',
      detail: 'VAT No. GB532445309',
      subLabel: 'United Kingdom VAT Record',
      enabled: true,
      sortOrder: 7,
      updatedAt: now,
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
      updatedAt: now,
    },
  ];
}
