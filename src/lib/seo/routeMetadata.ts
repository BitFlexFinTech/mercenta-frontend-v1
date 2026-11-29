/**
 * §SEO FOUNDATION — ROUTE METADATA BUILDER + APPLIER (pure, then imperative).
 *
 * `buildRouteMetadata` is PURE (no DOM, no clock, no network) so a validator can
 * assert its decisions directly. `applyRouteMetadata` is the ONE place the
 * document's metadata is written, so title/canonical/robots can never be set by
 * two competing code paths (which is how the homepage canonical ended up on
 * every route).
 *
 * FAIL-CLOSED RULES
 * -----------------
 * - An AUTHENTICATED app environment ('brand' | 'admin') is private
 *   regardless of the path: the session, not the URL, decides. A crawler can
 *   never reach that state, and a real user in it must not advertise an
 *   indexable page either.
 *   §P9 (programme decision 4) — REPOINTED from `('brand' | 'admin' | 'carrier')`:
 *   the carrier environment no longer exists.
 * - An unknown path is `noindex, nofollow` with NO canonical. We never point an
 *   arbitrary URL at the homepage.
 * - A private/unknown route REMOVES the canonical link rather than leaving the
 *   bootstrap one in place; a stale canonical is worse than none.
 *
 * §PHASE A3-2b (2026-11-29) — THIS STORE HAS NO PUBLIC ROUTES.
 *
 * This module used to resolve a path against a PUBLIC route registry
 * (`src/lib/seo/publicRoutes.ts`) that carried a title, a description, a canonical
 * URL and hreflang alternates for each marketing page, and it wrote the hreflang
 * alternates the localisation layer resolved. The shop-front LEFT this store, so
 * there are no public pages left to describe: every address this store serves is
 * either an AUTHENTICATED environment or an unrecognised path, and both are
 * `noindex, nofollow` with NO canonical. The public-route half of the old module is
 * removed rather than left resolving against an empty registry, and hreflang —
 * which exists ONLY for indexable pages — goes with it.
 */
import type { Environment } from '@/types';
import { BRAND_NAME } from '@/config/brand';

export type RobotsDirective = 'index, follow' | 'noindex, nofollow';

export interface RouteMetadata {
  /** Where the metadata came from — kept so a surface can explain itself. */
  kind: 'private' | 'unknown';
  path: string;
  title: string;
  description: string;
  robots: RobotsDirective;
  /** No canonical for a private or unknown path — always `null` (fail-closed). */
  canonicalUrl: string | null;
  reason: string;
}

export interface RouteMetadataInput {
  pathname: string;
  environment: Environment;
}

const PRIVATE_ENVIRONMENTS: readonly Environment[] = ['brand', 'admin'];

/**
 * Normalise a pathname: drop the query/hash, collapse `//`, strip a trailing slash.
 * Kept here (it moved with the module) so a validator can assert the SAME
 * normalisation the runtime uses.
 */
export function normalizePath(pathname: string): string {
  const raw = (pathname.split('?')[0] ?? '').split('#')[0] ?? '';
  const collapsed = raw.replace(/\/{2,}/g, '/');
  const stripped = collapsed.replace(/\/+$/, '');
  return stripped === '' ? '/' : stripped;
}

export function buildRouteMetadata(input: RouteMetadataInput): RouteMetadata {
  const path = normalizePath(input.pathname);

  if (PRIVATE_ENVIRONMENTS.includes(input.environment)) {
    return {
      kind: 'private',
      path,
      title: `${BRAND_NAME} — Portal`,
      description: `Authenticated Mercenta portal session. This surface is private and is not published to search engines.`,
      robots: 'noindex, nofollow',
      canonicalUrl: null,
      reason: `The active app environment is "${input.environment}" (authenticated), so the document must not be indexed.`,
    };
  }

  /* §PHASE A3-2b — the sign-in entry and any unrecognised path are BOTH `unknown`:
     this store serves no public page, so nothing here may be indexed or
     canonicalised. Fail-closed, exactly as an undeclared path always was. */
  return {
    kind: 'unknown',
    path,
    title: `${BRAND_NAME}`,
    description: `This address is not a published page of the ${BRAND_NAME} platform.`,
    robots: 'noindex, nofollow',
    canonicalUrl: null,
    reason: `${path} is not a page this store serves, so it must not be indexed or canonicalised to another page.`,
  };
}

/* ── DOM application (the ONLY writer of these document tags) ─────────────── */

function upsertMeta(doc: Document, attr: 'name' | 'property', key: string, content: string): void {
  let el = doc.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = doc.createElement('meta');
    el.setAttribute(attr, key);
    doc.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

/**
 * Remove every element a given meta tag may have created. Used for the canonical
 * mirror (`og:url`) when a route must not be canonicalised: leaving a stale value
 * behind would advertise a page that is not being described.
 */
function removeMeta(doc: Document, attr: 'name' | 'property', key: string): void {
  doc.head.querySelectorAll(`meta[${attr}="${key}"]`).forEach((el) => el.remove());
}

/**
 * Write the metadata into the live document. Idempotent: calling it twice with
 * the same metadata is a no-op in effect, and it never appends duplicates.
 *
 * §PHASE A3-2b — the hreflang alternates are GONE (there is no public route to
 * carry them), and a `null` canonical now REMOVES the `og:url` mirror too instead
 * of pointing it at a site origin this store does not serve.
 */
export function applyRouteMetadata(meta: RouteMetadata, doc: Document = document): void {
  doc.title = meta.title;
  upsertMeta(doc, 'name', 'description', meta.description);
  upsertMeta(doc, 'name', 'robots', meta.robots);
  upsertMeta(doc, 'name', 'googlebot', meta.robots);
  upsertMeta(doc, 'property', 'og:title', meta.title);
  upsertMeta(doc, 'property', 'og:description', meta.description);
  upsertMeta(doc, 'name', 'twitter:title', meta.title);
  upsertMeta(doc, 'name', 'twitter:description', meta.description);

  // The canonical link is the bootstrap tag, so there is exactly ONE canonical
  // element in the document at all times.
  let link = doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (meta.canonicalUrl === null) {
    if (link) link.remove();
    removeMeta(doc, 'property', 'og:url');
    return;
  }
  if (!link) {
    link = doc.createElement('link');
    link.setAttribute('rel', 'canonical');
    doc.head.appendChild(link);
  }
  link.setAttribute('href', meta.canonicalUrl);
  upsertMeta(doc, 'property', 'og:url', meta.canonicalUrl);
}