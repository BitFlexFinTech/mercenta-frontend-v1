import React, { useEffect, useMemo, useRef, useState } from 'react';
import { TalentProfileRecord } from '@/types/talent';
import { fetchWikipediaPortrait } from '@/utils/wikipediaPortrait';
import { VERIFIED_LOCAL_PORTRAITS } from '@/data/talent/talentPortraits';

interface TalentAvatarProps {
  talent: Pick<
    TalentProfileRecord,
    'name' | 'portraitUrl' | 'monogramInitials' | 'monogramAccent'
  > & {
    id?: string;
    identityCheckRequired?: boolean;
  };
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  autoResolveWiki?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<TalentAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

const LOWER_PORTRAIT_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(VERIFIED_LOCAL_PORTRAITS).map(([k, v]) => [k.toLowerCase().trim(), v.portraitUrl])
);

function resolveStaticPortraitUrl(name: string, explicitUrl?: string): string | undefined {
  if (explicitUrl && explicitUrl.trim()) return explicitUrl.trim();
  const trimmed = name.trim();
  if (!trimmed) return undefined;
  if (VERIFIED_LOCAL_PORTRAITS[trimmed]?.portraitUrl) {
    return VERIFIED_LOCAL_PORTRAITS[trimmed].portraitUrl;
  }
  const lower = trimmed.toLowerCase();
  if (LOWER_PORTRAIT_MAP[lower]) {
    return LOWER_PORTRAIT_MAP[lower];
  }
  const cleanName = trimmed.replace(/\s*\([^)]*\)/g, '').trim();
  if (VERIFIED_LOCAL_PORTRAITS[cleanName]?.portraitUrl) {
    return VERIFIED_LOCAL_PORTRAITS[cleanName].portraitUrl;
  }
  return LOWER_PORTRAIT_MAP[cleanName.toLowerCase()];
}

export const TalentAvatar: React.FC<TalentAvatarProps> = ({
  talent,
  size = 'md',
  className = '',
  autoResolveWiki = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const resolvedPrimaryUrl = useMemo(
    () => resolveStaticPortraitUrl(talent.name, talent.portraitUrl),
    [talent.name, talent.portraitUrl]
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [wikiFallbackUrl, setWikiFallbackUrl] = useState<string | null>(null);
  const [wikiAttempted, setWikiAttempted] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Reset image failure state whenever switching to a different talent or updating portraitUrl
  useEffect(() => {
    setImgFailed(false);
    setWikiFallbackUrl(null);
    setWikiAttempted(false);
  }, [talent.id, resolvedPrimaryUrl, talent.name]);

  // Lazy visibility check so large 86+ talent grids only resolve visible portraits
  useEffect(() => {
    if (!autoResolveWiki || talent.identityCheckRequired || wikiAttempted) return;
    if (resolvedPrimaryUrl && !imgFailed) return;

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [autoResolveWiki, talent.identityCheckRequired, resolvedPrimaryUrl, imgFailed, wikiAttempted]);

  // If no static portraitUrl exists (or if the primary portraitUrl errored) and identity is not flagged,
  // attempt one live Wikipedia REST lookup fallback once visible in viewport.
  useEffect(() => {
    if (!isVisible || !autoResolveWiki || talent.identityCheckRequired || wikiAttempted) return;
    if (resolvedPrimaryUrl && !imgFailed) return;

    let active = true;
    setWikiAttempted(true);
    // Strip parenthetical aliases e.g. "Beyoncé (Knowles)" or "Rema (Divine Ikubor)" for cleaner Wikipedia hits
    const lookupName = talent.name.replace(/\s*\([^)]*\)/g, '').trim();
    fetchWikipediaPortrait(lookupName).then((res) => {
      if (active && res?.url) {
        setWikiFallbackUrl(res.url);
        setImgFailed(false);
      }
    });
    return () => {
      active = false;
    };
  }, [
    isVisible,
    autoResolveWiki,
    talent.identityCheckRequired,
    resolvedPrimaryUrl,
    talent.name,
    imgFailed,
    wikiAttempted,
  ]);

  const effectiveSrc = !imgFailed && resolvedPrimaryUrl
    ? resolvedPrimaryUrl
    : wikiFallbackUrl;

  if (effectiveSrc) {
    return (
      <img
        src={effectiveSrc}
        alt={talent.name}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => {
          if (effectiveSrc === resolvedPrimaryUrl && wikiFallbackUrl) {
            setImgFailed(true);
          } else if (effectiveSrc === wikiFallbackUrl) {
            setWikiFallbackUrl(null);
            setImgFailed(true);
          } else {
            setImgFailed(true);
          }
        }}
        className={`${SIZE_CLASSES[size]} object-cover object-top border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label={talent.name}
      style={{ backgroundColor: talent.monogramAccent || '#18181B' }}
      className={`${SIZE_CLASSES[size]} flex items-center justify-center font-display font-bold tracking-tight text-white border border-black/15 shrink-0 select-none ${className}`}
    >
      {talent.monogramInitials}
    </div>
  );
};
