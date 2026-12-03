import { ExternalLink, ShieldCheck } from 'lucide-react';
import type { FooterBadgeArtworkVariant, FooterBadgeDto } from '@/lib/api/platformClient';

function isSafeClientUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function FooterBadgeArtwork({
  variant,
  title,
  customArtworkUrl,
}: {
  variant: FooterBadgeArtworkVariant;
  title: string;
  customArtworkUrl?: string;
}) {
  if (customArtworkUrl) {
    return (
      <div className="inline-flex min-w-[84px] items-center justify-center border border-zinc-200 bg-white px-2.5 py-1.5">
        <img
          src={customArtworkUrl}
          alt={title}
          referrerPolicy="no-referrer"
          className="h-6 max-w-[116px] object-contain"
        />
      </div>
    );
  }

  switch (variant) {
    case 'enterprise_nation':
      return (
        <div
          className="inline-flex min-w-[84px] items-center gap-2 border border-zinc-200 bg-white px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 28 24" className="h-5 w-6 shrink-0" fill="none">
            <circle cx="12" cy="12" r="9.5" stroke="#0F2C59" strokeWidth="1.8" />
            <path d="M5 12h14M12 2.5c2.8 2.6 4.2 5.8 4.2 9.5S14.8 18.9 12 21.5" stroke="#0077B6" strokeWidth="1.4" />
            <path d="M12 2.5C9.2 5.1 7.8 8.3 7.8 12s1.4 6.9 4.2 9.5" stroke="#0F2C59" strokeWidth="1.4" />
            <circle cx="22.5" cy="5.5" r="2.2" fill="#FF6A00" />
          </svg>
          <span className="font-sans text-[10px] font-bold uppercase tracking-[0.06em] text-[#0F2C59] leading-none">
            Enterprise
            <br />
            Nation
          </span>
        </div>
      );

    case 'btn':
      return (
        <div
          className="inline-flex min-w-[84px] items-center gap-2 border border-zinc-200 bg-white px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 28 24" className="h-5 w-6 shrink-0" fill="none">
            <rect x="1.5" y="2" width="25" height="20" rx="1.5" fill="#5A1024" />
            <path d="M8 6.5h4.2c1.4 0 2.3.7 2.3 1.8 0 .8-.5 1.4-1.2 1.6.9.2 1.5.9 1.5 1.8 0 1.2-1 2-2.5 2H8V6.5Zm2.1 2.9h1.8c.5 0 .8-.2.8-.6s-.3-.6-.8-.6h-1.8v1.2Zm0 2.7h2c.6 0 .9-.3.9-.7s-.3-.7-.9-.7h-2v1.4Z" fill="#FFFFFF" />
            <path d="M16.5 6.5h4.2v1.7h-1.3v5.5h-1.6V8.2h-1.3V6.5Z" fill="#E8C589" />
          </svg>
          <span className="font-sans text-[10px] font-bold uppercase tracking-[0.05em] text-[#5A1024] leading-none">
            Beverage
            <br />
            Trade Net
          </span>
        </div>
      );

    case 'sme_climate':
      return (
        <div
          className="inline-flex min-w-[84px] items-center gap-2 border border-zinc-200 bg-white px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 26 24" className="h-5 w-5 shrink-0" fill="none">
            <circle cx="13" cy="12" r="9.5" stroke="#065F46" strokeWidth="1.8" />
            <path
              d="M8.5 14.5C9.5 10 13 8 17.5 7.5c-.5 4.5-2.5 8-7 9l-2-2Z"
              fill="#10B981"
              stroke="#065F46"
              strokeWidth="1.2"
            />
          </svg>
          <span className="font-sans text-[10px] font-bold uppercase tracking-[0.05em] text-[#064E3B] leading-none">
            SME Climate
            <br />
            Hub
          </span>
        </div>
      );

    case 'race_to_zero':
      return (
        <div
          className="inline-flex min-w-[84px] items-center gap-2 border border-zinc-200 bg-white px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 26 24" className="h-5 w-5 shrink-0" fill="none">
            <circle cx="13" cy="12" r="9" stroke="#0284C7" strokeWidth="1.8" strokeDasharray="44 8" />
            <circle cx="13" cy="12" r="5" stroke="#0369A1" strokeWidth="1.6" />
            <circle cx="13" cy="12" r="1.8" fill="#0284C7" />
          </svg>
          <span className="font-sans text-[10px] font-bold uppercase tracking-[0.05em] text-[#0C4A6E] leading-none">
            UN Race
            <br />
            To Zero
          </span>
        </div>
      );

    case 'dhl_express':
      return (
        <div
          className="inline-flex min-w-[84px] items-center justify-between gap-2 border border-[#E5B800] bg-[#FFCC00] px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 88 22" className="h-5 w-[84px] shrink-0" fill="none">
            {/* Speed lines left */}
            <path d="M0 7h11l-1 2.2H0V7Zm0 3.8h10l-1 2.2H0v-2.2Zm0 3.8h9l-1 2.2H0v-2.2Z" fill="#D40511" />
            {/* DHL wordmark */}
            <text
              x="14"
              y="15.8"
              fill="#D40511"
              fontFamily="Arial Black, Impact, sans-serif"
              fontStyle="italic"
              fontWeight="900"
              fontSize="14.5"
              letterSpacing="-0.5"
            >
              DHL
            </text>
            {/* Speed lines right */}
            <path d="M77 7h11v2.2H76l1-2.2Zm-1 3.8h12V13H75l1-2.2Zm-1 3.8h13v2.2H74l1-2.2Z" fill="#D40511" />
            <text
              x="47"
              y="15"
              fill="#111111"
              fontFamily="Arial, sans-serif"
              fontWeight="800"
              fontSize="5.8"
              letterSpacing="0.5"
            >
              EXPRESS
            </text>
          </svg>
        </div>
      );

    default:
      return (
        <div
          className="inline-flex min-w-[84px] items-center justify-center gap-1.5 border border-zinc-200 bg-white px-2.5 py-1.5 text-zinc-900"
          aria-hidden="true"
        >
          <ShieldCheck className="h-4 w-4 text-[#FF6A00]" />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.08em]">
            {title.slice(0, 12)}
          </span>
        </div>
      );
  }
}

export function FooterTrustStrip({
  badges,
  previewSurface = 'theme',
}: {
  badges: FooterBadgeDto[];
  previewSurface?: 'theme' | 'light' | 'dark';
}) {
  const partnerBadges = badges.filter((b) => b.category === 'partner_logo');
  const complianceBadges = badges.filter((b) => b.category === 'uk_compliance');

  const surfaceStyles =
    previewSurface === 'light'
      ? {
          wrapper: 'border-[#E4E4E7] bg-[#FFFFFF] text-[#111111]',
          card: 'border-[#E4E4E7] bg-[#FAFAFA]',
          muted: 'text-[#52525B]',
          strong: 'text-[#09090B]',
          sub: 'text-[#71717A]',
        }
      : previewSurface === 'dark'
        ? {
            wrapper: 'border-[#27272A] bg-[#09090B] text-[#FAFAFA]',
            card: 'border-[#27272A] bg-[#111114]',
            muted: 'text-[#A1A1AA]',
            strong: 'text-[#FAFAFA]',
            sub: 'text-[#71717A]',
          }
        : {
            wrapper: 'border-hairline bg-[var(--mr-surface)] text-[var(--mr-text-strong)]',
            card: 'border-hairline bg-[var(--mr-surface)]',
            muted: 'text-[var(--mr-text-muted)]',
            strong: 'text-[var(--mr-text-strong)]',
            sub: 'text-[var(--mr-text-muted)]',
          };

  if (badges.length === 0) {
    return null;
  }

  return (
    <div
      className={`mt-14 border-t pt-8 ${surfaceStyles.wrapper}`}
      data-testid="footer-trust-row"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className={`font-mono text-ds-micro uppercase tracking-[0.16em] ${surfaceStyles.muted}`}>
          Memberships, Logistics &amp; UK Compliance
        </p>
        <p className={`font-mono text-[10px] uppercase tracking-[0.12em] ${surfaceStyles.sub}`}>
          Verified corporate records · No government or partner endorsement implied
        </p>
      </div>

      {partnerBadges.length > 0 && (
        <div className="flex flex-wrap items-stretch gap-3">
          {partnerBadges.map((badge) => {
            const safeLink = isSafeClientUrl(badge.linkUrl) ? badge.linkUrl : undefined;
            const inner = (
              <div
                className={`group flex h-full min-w-[205px] flex-1 sm:flex-initial items-center gap-3 border px-3.5 py-2.5 transition-colors ${surfaceStyles.card} ${
                  safeLink ? 'hover:border-[var(--mr-accent)]' : ''
                }`}
              >
                <FooterBadgeArtwork
                  variant={badge.artworkVariant}
                  title={badge.title}
                  customArtworkUrl={badge.customArtworkUrl}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-[12px] font-semibold leading-tight ${surfaceStyles.strong}`}>
                      {badge.detail}
                    </span>
                    {safeLink && (
                      <ExternalLink
                        className={`h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 ${surfaceStyles.muted}`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  {badge.subLabel && (
                    <p className={`mt-0.5 font-mono text-[10px] leading-tight ${surfaceStyles.sub}`}>
                      {badge.subLabel}
                    </p>
                  )}
                </div>
              </div>
            );

            return safeLink ? (
              <a
                key={badge.id}
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`footer-trust-${badge.slug}`}
                className="flex no-underline"
              >
                {inner}
              </a>
            ) : (
              <div key={badge.id} data-testid={`footer-trust-${badge.slug}`} className="flex">
                {inner}
              </div>
            );
          })}
        </div>
      )}

      {complianceBadges.length > 0 && (
        <div className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${partnerBadges.length > 0 ? 'mt-3' : ''}`}>
          {complianceBadges.map((badge) => {
            const safeLink = isSafeClientUrl(badge.linkUrl) ? badge.linkUrl : undefined;
            const inner = (
              <div
                className={`group flex h-full w-full flex-col justify-between border px-4 py-3 transition-colors ${surfaceStyles.card} ${
                  safeLink ? 'hover:border-[var(--mr-accent)]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {badge.customArtworkUrl ? (
                        <img
                          src={badge.customArtworkUrl}
                          alt={badge.title}
                          referrerPolicy="no-referrer"
                          className="h-4 w-4 object-contain shrink-0"
                        />
                      ) : (
                        <svg
                          viewBox="0 0 20 16"
                          className={`h-3.5 w-4 shrink-0 ${surfaceStyles.strong}`}
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M2 13h16M3.5 10.5h13L15.5 5l-3 2.5L10 3 7.5 7.5 4.5 5l-1 5.5Z"
                            stroke="currentColor"
                            strokeWidth="1.4"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                      <span
                        className={`font-mono text-[10px] font-semibold uppercase tracking-[0.14em] truncate ${surfaceStyles.muted}`}
                      >
                        {badge.title}
                      </span>
                    </div>
                    {safeLink && (
                      <ExternalLink
                        className={`h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 ${surfaceStyles.muted}`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className={`mt-1.5 font-mono text-[13px] font-semibold tabular-nums leading-snug ${surfaceStyles.strong}`}>
                    {badge.detail}
                  </p>
                </div>

                {(badge.subLabel || badge.statusPill) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {badge.subLabel && (
                      <span className={`text-[11px] ${surfaceStyles.sub}`}>
                        {badge.subLabel}
                      </span>
                    )}
                    {badge.statusPill && (
                      <span className="inline-flex items-center border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] text-amber-600 dark:text-amber-400">
                        {badge.statusPill}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );

            return safeLink ? (
              <a
                key={badge.id}
                href={safeLink}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`footer-trust-${badge.slug}`}
                className="flex no-underline"
              >
                {inner}
              </a>
            ) : (
              <div key={badge.id} data-testid={`footer-trust-${badge.slug}`} className="flex">
                {inner}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
