/**
 * §MILESTONE B — ACTIVE-HOST RESOLUTION (address detection).
 *
 * The platform can be served from three addresses: the local dev server, the
 * demo mirror (https://demo.mercenta.co.uk) and the production host
 * (https://app.mercenta.co.uk). This module is the ONE owner of "which host are
 * we on right now?" and exposes the correct absolute base URLs for building
 * links / OAuth redirects, so no component re-hardcodes another origin.
 *
 * The URL set is read from the VITE_ (browser) / NEXT_PUBLIC_ (server) mirrors
 * declared in `.env.example`, falling back to the fail-safe defaults below when
 * none is configured. It is PURE apart from reading the ambient host, so its
 * rules can be EXECUTED and proved by
 * `scripts/validate-active-host.mjs` (`npm run validate:active-host`).
 */
export type ActiveHost = 'local' | 'demo' | 'production' | 'unknown';

export interface HostConfig {
  localUrl: string;
  demoUrl: string;
  productionUrl: string;
}

function env(key: string): string {
  const v =
    typeof import.meta !== 'undefined' && (import.meta as any).env?.[key];
  return String(v ?? '').trim();
}

/** The configured URL set (single source; .env.example carries the mirrors). */
export function hostConfig(): HostConfig {
  return {
    localUrl:
      env('VITE_APP_URL') || env('NEXT_PUBLIC_APP_URL') || 'http://localhost:3000',
    demoUrl:
      env('VITE_STAGING_URL') ||
      env('NEXT_PUBLIC_STAGING_URL') ||
      'https://demo.mercenta.co.uk',
    productionUrl:
      env('VITE_PRODUCTION_URL') ||
      env('NEXT_PUBLIC_PRODUCTION_URL') ||
      'https://app.mercenta.co.uk',
  };
}

function originHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Resolve which Mercenta host `hostname` (default: the current window host) is.
 * Fails closed: an empty host is `unknown`, never mistaken for production.
 */
export function resolveActiveHost(hostname?: string): ActiveHost {
  const cfg = hostConfig();
  const host = (hostname ?? (typeof window !== 'undefined' ? window.location.hostname : ''))
    .replace(/^www\./, '')
    .toLowerCase();
  if (!host) return 'unknown';
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.local')) return 'local';
  if (host.endsWith(originHost(cfg.demoUrl))) return 'demo';
  if (host.endsWith(originHost(cfg.productionUrl))) return 'production';
  return 'unknown';
}

/** Whether the running host is the demo mirror. */
export function isDemoHost(hostname?: string): boolean {
  return resolveActiveHost(hostname) === 'demo';
}

/** Whether the running host is the production host. */
export function isProductionHost(hostname?: string): boolean {
  return resolveActiveHost(hostname) === 'production';
}

/**
 * The platform origin to use on the running host: the demo mirror on the demo
 * host, the production host everywhere else (SSR / unknown default safe).
 */
export function resolvePlatformOrigin(hostname?: string): string {
  return isDemoHost(hostname) ? hostConfig().demoUrl : hostConfig().productionUrl;
}

/** The canonical corporate production hostname (mercenta.co.uk). */
export const CORPORATE_HOST = 'mercenta.co.uk';

import type { EnvironmentMode } from './environment';

/**
 * §OWNER RULE (2026-12-05) — THE ADDRESS DECIDES THE DATA MODE.
 *
 * The owner's words: "app.mercenta.co.uk should show only live data… the
 * demo.mercenta.co.uk … is the one with all the demo data that we can play
 * around with." ONE platform build therefore serves every address, and the data
 * mode may NOT depend on a build setting a deploy could get wrong:
 *
 *   · demo.mercenta.co.uk → `demo` — seeded data, providers simulated, demo banner
 *   · app.mercenta.co.uk  → `live` — real data only; a sample row is NEVER shown
 *   · local / unknown     → `null`, so the build default (dev convenience) stands
 *
 * It lives HERE, in the ONE owner of "which address am I on?", and
 * `src/config/environment.ts` (the ONE data-mode switch) consumes it. Pure and
 * hostname-driven, so it is EXECUTED and proved by scripts/validate-active-host.mjs.
 */
export function environmentModeForHost(hostname?: string): EnvironmentMode | null {
  const host = resolveActiveHost(hostname);
  if (host === 'demo') return 'demo';
  if (host === 'production') return 'live';
  return null;
}
