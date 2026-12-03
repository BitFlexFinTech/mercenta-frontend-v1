import React from 'react';

export type CountryFlagCode =
  | 'GB'
  | 'SCT'
  | 'US'
  | 'FR'
  | 'MX'
  | 'PL'
  | 'ZA'
  | 'NG'
  | 'KR'
  | 'IN'
  | 'CA'
  | 'DE'
  | 'JP'
  | 'IT'
  | 'ES'
  | 'IE'
  | 'AU'
  | 'NL'
  | 'SE'
  | 'NZ'
  | 'AR'
  | 'CL'
  | 'EU'
  | 'GLOBAL';

export function resolveCountryCode(input?: string | null): CountryFlagCode {
  if (!input) return 'GLOBAL';
  const raw = input.trim().toLowerCase();
  if (!raw) return 'GLOBAL';

  if (raw === 'sct' || raw === 'sco' || raw.includes('scotland') || raw.includes('speyside') || raw.includes('aberlour')) return 'SCT';
  if (raw === 'gb' || raw === 'uk' || raw.includes('united kingdom') || raw.includes('london') || raw.includes('england') || raw.includes('wales') || raw.includes('british')) return 'GB';
  if (raw === 'us' || raw === 'usa' || raw.includes('united states') || raw.includes('los angeles') || raw.includes('new york') || raw.includes('beverly hills') || raw.includes('nashville') || raw.includes('vernon') || raw.includes('north america') || raw.includes('american') || raw.startsWith('us ')) return 'US';
  if (raw === 'za' || raw === 'zaf' || raw.includes('south africa') || raw.includes('stellenbosch') || raw.includes('cape town')) return 'ZA';
  if (raw === 'ng' || raw === 'nga' || raw.includes('nigeria') || raw.includes('lagos')) return 'NG';
  if (raw === 'fr' || raw === 'fra' || raw.includes('france') || raw.includes('paris') || raw.includes('champagne')) return 'FR';
  if (raw === 'mx' || raw === 'mex' || raw.includes('mexico') || raw.includes('oaxaca') || raw.includes('jalisco')) return 'MX';
  if (raw === 'pl' || raw === 'pol' || raw.includes('poland') || raw.includes('krzesk')) return 'PL';
  if (raw === 'kr' || raw === 'kor' || raw.includes('south korea') || raw.includes('korea') || raw.includes('seoul')) return 'KR';
  if (raw === 'in' || raw === 'ind' || raw.includes('india') || raw.includes('mumbai')) return 'IN';
  if (raw === 'ca' || raw === 'can' || raw.includes('canada') || raw.includes('toronto') || raw.includes('vancouver')) return 'CA';
  if (raw === 'de' || raw === 'deu' || raw.includes('germany') || raw.includes('berlin') || raw.includes('munich')) return 'DE';
  if (raw === 'jp' || raw === 'jpn' || raw.includes('japan') || raw.includes('tokyo')) return 'JP';
  if (raw === 'it' || raw === 'ita' || raw.includes('italy') || raw.includes('milan') || raw.includes('tuscany')) return 'IT';
  if (raw === 'es' || raw === 'esp' || raw.includes('spain') || raw.includes('madrid')) return 'ES';
  if (raw === 'ie' || raw === 'irl' || raw.includes('ireland') || raw.includes('dublin')) return 'IE';
  if (raw === 'au' || raw === 'aus' || raw.includes('australia') || raw.includes('sydney') || raw.includes('melbourne')) return 'AU';
  if (raw === 'nl' || raw === 'nld' || raw.includes('netherlands') || raw.includes('amsterdam')) return 'NL';
  if (raw === 'se' || raw === 'swe' || raw.includes('sweden') || raw.includes('stockholm')) return 'SE';
  if (raw === 'nz' || raw === 'nzl' || raw.includes('new zealand')) return 'NZ';
  if (raw === 'ar' || raw === 'arg' || raw.includes('argentina')) return 'AR';
  if (raw === 'cl' || raw === 'chl' || raw.includes('chile')) return 'CL';
  if (raw === 'eu' || raw.includes('europe')) return 'EU';
  return 'GLOBAL';
}

const COUNTRY_LABEL: Record<CountryFlagCode, string> = {
  GB: 'United Kingdom',
  SCT: 'Scotland (UK)',
  US: 'United States',
  FR: 'France',
  MX: 'Mexico',
  PL: 'Poland',
  ZA: 'South Africa',
  NG: 'Nigeria',
  KR: 'South Korea',
  IN: 'India',
  CA: 'Canada',
  DE: 'Germany',
  JP: 'Japan',
  IT: 'Italy',
  ES: 'Spain',
  IE: 'Ireland',
  AU: 'Australia',
  NL: 'Netherlands',
  SE: 'Sweden',
  NZ: 'New Zealand',
  AR: 'Argentina',
  CL: 'Chile',
  EU: 'Europe',
  GLOBAL: 'Global / International',
};

interface CountryFlagProps {
  country?: string | null;
  code?: CountryFlagCode;
  size?: 'xs' | 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CountryFlagProps['size']>, string> = {
  xs: 'w-3.5 h-[10.5px]',
  sm: 'w-[18px] h-[13.5px]',
  md: 'w-6 h-[18px]',
};

function renderFlagArtwork(code: CountryFlagCode) {
  switch (code) {
    case 'GB':
      return (
        <>
          <rect width="24" height="18" fill="#012169" />
          <path d="M0 0 L24 18 M24 0 L0 18" stroke="#FFFFFF" strokeWidth="3.6" />
          <path d="M0 0 L24 18 M24 0 L0 18" stroke="#C8102E" strokeWidth="2" />
          <path d="M12 0 V18 M0 9 H24" stroke="#FFFFFF" strokeWidth="5.4" />
          <path d="M12 0 V18 M0 9 H24" stroke="#C8102E" strokeWidth="3.2" />
        </>
      );
    case 'SCT':
      return (
        <>
          <rect width="24" height="18" fill="#005EB8" />
          <path d="M0 0 L24 18 M24 0 L0 18" stroke="#FFFFFF" strokeWidth="3.6" />
        </>
      );
    case 'US':
      return (
        <>
          <rect width="24" height="18" fill="#FFFFFF" />
          {[0, 2.57, 5.14, 7.71, 10.28, 12.85, 15.43].map((y, idx) => (
            <rect key={idx} x="0" y={y} width="24" height="1.38" fill="#B22234" />
          ))}
          <rect width="10.8" height="9.6" fill="#3C3B6E" />
          <circle cx="2.5" cy="2.3" r="0.6" fill="#FFFFFF" />
          <circle cx="5.4" cy="2.3" r="0.6" fill="#FFFFFF" />
          <circle cx="8.3" cy="2.3" r="0.6" fill="#FFFFFF" />
          <circle cx="3.9" cy="4.8" r="0.6" fill="#FFFFFF" />
          <circle cx="6.8" cy="4.8" r="0.6" fill="#FFFFFF" />
          <circle cx="2.5" cy="7.3" r="0.6" fill="#FFFFFF" />
          <circle cx="5.4" cy="7.3" r="0.6" fill="#FFFFFF" />
          <circle cx="8.3" cy="7.3" r="0.6" fill="#FFFFFF" />
        </>
      );
    case 'FR':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#002395" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#ED2939" />
        </>
      );
    case 'MX':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#006847" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#CE1126" />
          <circle cx="12" cy="9" r="2.2" fill="#8D5524" />
        </>
      );
    case 'PL':
      return (
        <>
          <rect width="24" height="9" y="0" fill="#FFFFFF" />
          <rect width="24" height="9" y="9" fill="#DC143C" />
        </>
      );
    case 'ZA':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#E03C31" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#001489" />
          <polygon points="0,0 11,9 0,18" fill="#FFFFFF" />
          <polygon points="0,1.6 9.5,9 0,16.4" fill="#007749" />
          <rect x="8.5" y="7" width="15.5" height="4" fill="#007749" />
          <polygon points="0,3.2 7,9 0,14.8" fill="#FFB81C" />
          <polygon points="0,4.8 5.2,9 0,13.2" fill="#000000" />
        </>
      );
    case 'NG':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#008751" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#008751" />
        </>
      );
    case 'KR':
      return (
        <>
          <rect width="24" height="18" fill="#FFFFFF" />
          <circle cx="12" cy="9" r="4.2" fill="#CD2E3A" />
          <path d="M7.8 9 A4.2 4.2 0 0 0 16.2 9 A2.1 2.1 0 0 0 12 9 A2.1 2.1 0 0 1 7.8 9 Z" fill="#0047A0" />
          <path d="M4 3.5 L6.5 2 M4.8 4.6 L7.3 3.1 M17.5 2 L20 3.5 M16.7 3.1 L19.2 4.6 M4 14.5 L6.5 16 M17.5 16 L20 14.5" stroke="#111827" strokeWidth="1.1" />
        </>
      );
    case 'IN':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#FF9933" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#138808" />
          <circle cx="12" cy="9" r="2.1" fill="none" stroke="#000080" strokeWidth="1.1" />
        </>
      );
    case 'CA':
      return (
        <>
          <rect width="6" height="18" x="0" fill="#D80621" />
          <rect width="12" height="18" x="6" fill="#FFFFFF" />
          <rect width="6" height="18" x="18" fill="#D80621" />
          <polygon points="12,4 13.4,7.6 16.2,6.8 14.6,9.8 16.4,11 13,11.6 13,14 11,14 11,11.6 7.6,11 9.4,9.8 7.8,6.8 10.6,7.6" fill="#D80621" />
        </>
      );
    case 'DE':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#000000" />
          <rect width="24" height="6" y="6" fill="#DD0000" />
          <rect width="24" height="6" y="12" fill="#FFCE00" />
        </>
      );
    case 'JP':
      return (
        <>
          <rect width="24" height="18" fill="#FFFFFF" />
          <circle cx="12" cy="9" r="4.8" fill="#BC002D" />
        </>
      );
    case 'IT':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#009246" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#CE2B37" />
        </>
      );
    case 'ES':
      return (
        <>
          <rect width="24" height="4.5" y="0" fill="#AA151B" />
          <rect width="24" height="9" y="4.5" fill="#F1BF00" />
          <rect width="24" height="4.5" y="13.5" fill="#AA151B" />
          <rect width="2.8" height="3.6" x="6" y="7.2" fill="#AA151B" />
        </>
      );
    case 'IE':
      return (
        <>
          <rect width="8" height="18" x="0" fill="#169B62" />
          <rect width="8" height="18" x="8" fill="#FFFFFF" />
          <rect width="8" height="18" x="16" fill="#FF883E" />
        </>
      );
    case 'AU':
    case 'NZ':
      return (
        <>
          <rect width="24" height="18" fill="#012169" />
          <rect width="11" height="9" fill="#012169" />
          <path d="M0 0 L11 9 M11 0 L0 9" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M5.5 0 V9 M0 4.5 H11" stroke="#FFFFFF" strokeWidth="2.4" />
          <path d="M5.5 0 V9 M0 4.5 H11" stroke="#C8102E" strokeWidth="1.3" />
          <circle cx="17.5" cy="5.5" r="1.1" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="19.5" cy="10" r="1.1" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
          <circle cx="16.5" cy="13.5" r="1.1" fill={code === 'NZ' ? '#C8102E' : '#FFFFFF'} />
        </>
      );
    case 'NL':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#AE1C28" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#21468B" />
        </>
      );
    case 'SE':
      return (
        <>
          <rect width="24" height="18" fill="#006AA7" />
          <rect x="7" y="0" width="3.5" height="18" fill="#FECC00" />
          <rect x="0" y="7.2" width="24" height="3.5" fill="#FECC00" />
        </>
      );
    case 'AR':
      return (
        <>
          <rect width="24" height="6" y="0" fill="#74ACDF" />
          <rect width="24" height="6" y="6" fill="#FFFFFF" />
          <rect width="24" height="6" y="12" fill="#74ACDF" />
          <circle cx="12" cy="9" r="1.8" fill="#F6B40E" />
        </>
      );
    case 'CL':
      return (
        <>
          <rect width="24" height="9" y="0" fill="#FFFFFF" />
          <rect width="24" height="9" y="9" fill="#D52B1E" />
          <rect width="9" height="9" x="0" y="0" fill="#0039A6" />
          <circle cx="4.5" cy="4.5" r="1.5" fill="#FFFFFF" />
        </>
      );
    case 'EU':
      return (
        <>
          <rect width="24" height="18" fill="#003399" />
          <circle cx="12" cy="9" r="5" fill="none" stroke="#FFCC00" strokeWidth="1.5" strokeDasharray="1.3 2.1" />
        </>
      );
    default:
      return (
        <>
          <rect width="24" height="18" fill="#1E293B" />
          <circle cx="12" cy="9" r="5.5" fill="none" stroke="#38BDF8" strokeWidth="1.4" />
          <ellipse cx="12" cy="9" rx="2.5" ry="5.5" fill="none" stroke="#38BDF8" strokeWidth="1.1" />
          <line x1="6.5" y1="9" x2="17.5" y2="9" stroke="#38BDF8" strokeWidth="1.1" />
        </>
      );
  }
}

export const CountryFlag: React.FC<CountryFlagProps> = ({
  country,
  code,
  size = 'sm',
  showLabel = false,
  className = '',
}) => {
  const resolvedCode = code ?? resolveCountryCode(country);
  const title = country?.trim() ? `${country} (${COUNTRY_LABEL[resolvedCode]})` : COUNTRY_LABEL[resolvedCode];

  return (
    <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`} title={title}>
      <svg
        viewBox="0 0 24 18"
        role="img"
        aria-label={title}
        className={`${SIZE_CLASSES[size]} rounded-[2px] border border-zinc-300/80 dark:border-zinc-700/80 shadow-[0_0_0_0.5px_rgba(0,0,0,0.06)] shrink-0 overflow-hidden`}
      >
        {renderFlagArtwork(resolvedCode)}
      </svg>
      {showLabel ? (
        <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
          {country?.trim() || COUNTRY_LABEL[resolvedCode]}
        </span>
      ) : null}
    </span>
  );
};
