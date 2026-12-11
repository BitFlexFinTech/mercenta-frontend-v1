/**
 * §CORRECTION (2026-12-12) — THE TYPES AND THE LIST NOW COME FROM ONE OWNER.
 *
 * This module used to DECLARE the badge types and the eight seed rows itself. So did
 * `src/lib/api/platformClient.ts`, and the two had already drifted (8 rows here vs 7 in the
 * browser fallback, and two different `updatedAt` stamps). Both runtimes now read
 * `src/config/footerBadges.ts`, and `scripts/validate-footer-badges-ssot.mjs` fails if a
 * second copy reappears.
 *
 * The import is RELATIVE and carries the `.ts` extension on purpose: the plain-node Express
 * server reads this file with no `@/` alias, exactly like `shippingCommercial.ts`.
 */
import {
  type FooterBadgeCategory,
  type FooterBadgeArtworkVariant,
  type FooterBadgeRecord,
  FOOTER_BADGES_UPDATED_AT,
  createInitialFooterBadges as createBadgesFromOwner,
} from '../src/config/footerBadges.ts';

export type { FooterBadgeCategory, FooterBadgeArtworkVariant, FooterBadgeRecord };

/* Kept as a local binding so the sanitizers below can name the stamp without importing it
   twice; the VALUE is the owner's, never a literal in this file. */
export const FOOTER_BADGE_SEED_STAMP = FOOTER_BADGES_UPDATED_AT;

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
  /* §CORRECTION (2026-12-12) — ONE OWNER.
     The eight badges and their date stamp live in `src/config/footerBadges.ts`. This
     function is only the SERVER's reader of that owner; it must not hold a second copy,
     which is what had drifted (8 rows here vs 7 in the browser fallback, and two different
     `updatedAt` stamps). `scripts/validate-footer-badges-ssot.mjs` fails if a copy returns. */
  return createBadgesFromOwner();
}
