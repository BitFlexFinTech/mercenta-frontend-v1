import { useEffect, useState } from 'react';
import {
  PUBLIC_COOKIE_SETTINGS_LABEL,
  PUBLIC_PROMISE,
  PUBLIC_COMPANY_NAME,
  PUBLIC_FOOTER_COLUMNS,
  PUBLIC_COMPANY_NUMBER,
  PUBLIC_REGISTERED_OFFICE,
  PUBLIC_JURISDICTION_LINE,
  PUBLIC_CONTACT_EMAIL,
  PUBLIC_TELEPHONE,
  PUBLIC_ADMIN_EMAIL,
  PUBLIC_LINK,
  publicCompanyLine,
  type PublicLinkPage,
} from '@/config/positioning';
import { COMPANY_TAX_REGISTRATION } from '@/config/company';
import { COOKIE_SETTINGS_EVENT } from '@/components/marketing/CookieNotice';
import { BrandLockup } from '@/components/shared/BrandLockup';
import { FooterTrustStrip } from '@/components/shared/FooterTrustStrip';
import {
  DEFAULT_PUBLIC_FOOTER_BADGES,
  FOOTER_BADGES_UPDATED_EVENT,
  fetchPublicFooterBadges,
  type FooterBadgeDto,
} from '@/lib/api/platformClient';
import { APPROVED_CATEGORIES } from '@/types';

/**
 * §BRAND REDESIGN (2026-11-19) — THE FOOTER, REBUILT TO THE APPROVED SPEC.
 *
 * THREE DEFECTS THIS CLOSES:
 *  1. THE LOGO DID NOT SWITCH — it rendered the WHITE wordmark on every
 *     background, so it was invisible on the light appearance. `BrandLockup` now
 *     picks the approved master for the actual background.
 *  2. THE COMPANY DISCLOSURE WAS INCOMPLETE — the legal name, jurisdiction and
 *     registered office were published, but NOT the company number, the VAT
 *     number or a contact address. All three already existed in the config; they
 *     are now published from their owners.
 *  3. THERE WAS NO TRUST ROW — six positions plus a reserved seventh now exist.
 *
 * §EORI IS DELIBERATELY ABSENT. `COMPANY_TAX_REGISTRATION.eoriNumber` is marked
 * `eoriPublicationAllowed: false` and is NOT referenced in this file at all, so
 * it cannot leak by accident. Explicit owner instruction.
 *
 * §NOTHING IS INVENTED. Every fact is read from its owner.
 */

interface PublicFooterProps {
  onNavigate: (page: PublicLinkPage) => void;
  onOpenPortal: () => void;
}

export function PublicFooter({ onNavigate, onOpenPortal }: PublicFooterProps) {
  const [trustBadges, setTrustBadges] = useState<FooterBadgeDto[]>(DEFAULT_PUBLIC_FOOTER_BADGES);

  useEffect(() => {
    let active = true;
    const loadBadges = () => {
      void fetchPublicFooterBadges()
        .then((badges) => {
          if (active) setTrustBadges(badges);
        })
        .catch(() => {
          // Retain synchronous seeded fallback if offline
        });
    };
    loadBadges();
    window.addEventListener(FOOTER_BADGES_UPDATED_EVENT, loadBadges);
    return () => {
      active = false;
      window.removeEventListener(FOOTER_BADGES_UPDATED_EVENT, loadBadges);
    };
  }, []);

  const linkClass =
    'text-ds-label text-[var(--mr-text-muted)] hover:text-[var(--mr-accent)] transition-colors cursor-pointer block py-0.5 text-left';

  /**
   * §BATCH 2 GATE DEFECT FIXED AT SOURCE (2026-11-21) — EACH DESTINATION IS
   * PUBLISHED ONCE.
   *
   * MEASURED DEFECT: `PUBLIC_NAV` legitimately offers "Category Specialization"
   * in TWO groups (Solutions and Categories), so the footer — which renders every
   * group's children — printed the same link twice. The browser spec
   * `e2e/public-chrome.spec.ts` caught it as a strict-mode violation; the static
   * validator could not, because it collects the referenced ids into a Set and a
   * Set collapses duplicates. A sitemap that lists one destination twice is a real
   * defect (duplicate content, two tab stops for one page), so the footer now
   * records what it has already published and skips a repeat.
   *
   * The HEADER is deliberately unchanged: a menu may offer the same destination in
   * two places without being wrong. Only the footer, whose job is an exhaustive
   * and unambiguous sitemap, is de-duplicated.
   */
  const renderedPages = new Set<string>();

  return (
    <footer className="border-t border-hairline bg-[var(--mr-surface)]">
      <div className="mx-auto max-w-7xl px-6 py-14">
        {/* ── Brand column + the navigation groups ─────────────────────────── */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,320px)_1fr]">
          <div>
            <BrandLockup className="h-14 w-auto" variant="dark" />
            <p className="mt-5 text-ds-label leading-relaxed text-[var(--mr-text-muted)]">
              {PUBLIC_PROMISE}
            </p>
            <button
              onClick={onOpenPortal}
              className="mt-5 bg-[var(--mr-accent)] px-5 py-2.5 text-ds-label font-semibold text-[var(--mr-on-accent)] transition-opacity hover:opacity-90"
            >
              Request Partner Access
            </button>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 md:grid-cols-3 xl:grid-cols-4">
            {PUBLIC_FOOTER_COLUMNS.map((column) => {
              if (column.kind === 'categories') {
                return (
                  <div key={column.heading}>
                    <h4 className="mb-3 font-mono text-ds-label uppercase tracking-[0.16em] text-[var(--mr-text-strong)]">
                      {column.heading}
                    </h4>
                    <div>
                      {APPROVED_CATEGORIES.map((cat) => (
                        <span
                          key={cat}
                          className="block py-0.5 text-ds-label text-[var(--mr-text-muted)]"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              }
              const legalPages = new Set<string>([PUBLIC_LINK.privacy.page, PUBLIC_LINK.terms.page]);
              const children = column.links.filter((child) => {
                if (legalPages.has(child.page)) return false;
                /* §EACH DESTINATION ONCE — see the note on `renderedPages`. */
                if (renderedPages.has(child.page)) return false;
                renderedPages.add(child.page);
                return true;
              });
              if (children.length === 0) return null;
              return (
                <div key={column.heading}>
                  <h4 className="mb-3 font-mono text-ds-label uppercase tracking-[0.16em] text-[var(--mr-text-strong)]">
                    {column.heading}
                  </h4>
                  <div>
                    {children.map((child) => (
                      <button
                        key={child.page}
                        onClick={() => onNavigate(child.page)}
                        className={linkClass}
                      >
                        {child.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {/* §BATCH 2 GATE DEFECT FIXED AT SOURCE (2026-11-21) — the hardcoded
                "Product Categories" block that used to sit here is DELETED. The
                column model already declares a`kind: 'categories'`column, which
                renders the same ten APPROVED_CATEGORIES. Two owners meant the
                footer printed the heading and the full list TWICE, and the
                approved categories were being retyped in a second place — the
                exact single-source-of-truth violation the model exists to
                prevent. The model's column is now the only one. */}
            <div>
              <h4 className="mb-3 font-mono text-ds-label uppercase tracking-[0.16em] text-[var(--mr-text-strong)]">
                Legal
              </h4>
              <div>
                {[PUBLIC_LINK.privacy, PUBLIC_LINK.terms].map((link) => (
                  <button key={link.page} onClick={() => onNavigate(link.page)} className={linkClass}>
                    {link.label}
                  </button>
                ))}
                <button
                  onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}
                  className={linkClass}
                >
                  {PUBLIC_COOKIE_SETTINGS_LABEL}
                </button>
              </div>
            </div>
          </nav>
        </div>

        {/* ── Memberships, Logistics & UK Compliance strip ────────────────── */}
        <FooterTrustStrip badges={trustBadges} />

        {/* ── Company disclosure ───────────────────────────────────────────── */}
        <div className="mt-10 border-t border-hairline pt-8">
          <p className="font-mono text-ds-label uppercase tracking-[0.16em] text-[var(--mr-text-strong)]">
            {publicCompanyLine()}
          </p>
          <div className="mt-3 flex flex-col gap-1.5 text-ds-label text-[var(--mr-text-muted)]">
            <span>
              {PUBLIC_JURISDICTION_LINE} · Company number {PUBLIC_COMPANY_NUMBER}
            </span>
            <span>Registered office: {PUBLIC_REGISTERED_OFFICE}</span>
            <span>Telephone: {PUBLIC_TELEPHONE}</span>
            {COMPANY_TAX_REGISTRATION.vatRegistered && (
              <span>VAT registration number: {COMPANY_TAX_REGISTRATION.vatNumber}</span>
            )}
            <span>
              Contact:{''}
              <a
                href={`mailto:${PUBLIC_CONTACT_EMAIL}`}
                className="text-[var(--mr-accent)] hover:underline"
              >
                {PUBLIC_CONTACT_EMAIL}
              </a>
            </span>
            <span>
              Data protection and security contact: <a
                href={`mailto:${PUBLIC_ADMIN_EMAIL}`}
                className="text-[var(--mr-accent)] hover:underline"
              >
                {PUBLIC_ADMIN_EMAIL}
              </a>
            </span>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center gap-2 border-t border-hairline pt-6 text-center">
          <p className="font-mono text-ds-micro uppercase tracking-[0.14em] text-[var(--mr-text-muted)]">
            Global Brands. UK Distribution. Smarter Growth.
          </p>
          <p className="font-mono text-ds-micro text-[var(--mr-text-muted)]">
            &copy; {new Date().getFullYear()} {PUBLIC_COMPANY_NAME}. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
