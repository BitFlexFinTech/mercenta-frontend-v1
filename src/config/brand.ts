/**
 * Single source of truth for brand identity.
 * NEVER hardcode the brand name as a string literal anywhere else in the
 * codebase — always import from here. Renaming should be a one-line edit to
 * this file plus swapping the logo asset in src/assets/.
 */
export const BRAND_NAME = 'Mercenta Partners';
export const BRAND_LEGAL_NAME = 'Mercenta Partners Ltd';
export const BRAND_DOMAIN = 'mercenta.co.uk';

/**
 * §PHASE A3-2b (2026-11-29) — THE SHOP-FRONT'S ADDRESS.
 *
 * After the split the public website is a SEPARATE store (`BitFlexFinTech/Mercenta`)
 * served at this origin, while the platform (this store) is served at `app.` plus
 * the same domain. The platform LINKS OUT to the shop-front rather than rendering
 * a public site of its own, so this is the ONE place that cross-site address is
 * composed — never a hand-written literal at a call site.
 */
export const SHOPFRONT_ORIGIN = `https://${BRAND_DOMAIN}`;

/**
 * Known exception: index.html keeps a static bootstrap <title> for pre-JS
 * rendering; main.tsx immediately overrides it with BRAND_NAME at runtime.
 * If the brand is renamed, update that one static string too.
 */
