/**
 * §EM-B2 (2026-12-15) — THE ONE OWNER OF EMAIL DESIGN TOKENS.
 *
 * WHY THIS EXISTS. `docs/EMAIL_AUDIT_AND_PLAN.md` §EM-3 requires ONE layout, with the
 * colours **Mercenta black, signal orange and white**, written INLINE into the HTML
 * (email clients strip stylesheets), and it forbids a colour typed by hand into a
 * template. This file is the single place those colours live; every email component
 * imports them from here, so no template can carry its own palette.
 *
 * The neutrals are the project's own zinc scale (zinc-700/500/200/100), used by the
 * design system elsewhere, so the emails match the app rather than inventing a palette.
 */
export const EMAIL_THEME = {
  /** Mercenta black — the header band and headings. */
  black: '#000000',
  /** Signal orange — the one call-to-action colour. */
  orange: '#FF6A00',
  white: '#FFFFFF',
  /** Body ink (zinc-700). */
  ink: '#3F3F46',
  /** Muted ink for the footer (zinc-500). */
  muted: '#71717A',
  /** Hairline rules (zinc-200). */
  line: '#E4E4E7',
  /** Page background behind the card (zinc-100). */
  pageBg: '#F4F4F5',
  /** A single, system font stack — no external font (no third-party request). */
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  /** Body text is 16px or larger (mobile rule, §EM-3). */
  bodyPx: 16,
  radius: 6,
  /** Single column, no fixed widths (mobile rule, §EM-3). */
  maxWidth: 560,
} as const;

export type EmailTheme = typeof EMAIL_THEME;
