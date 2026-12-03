import React, { useState } from 'react';
import { useOptionalAppearance } from '@/context/AppearanceContext';

interface BrandIdentitySpec {
  idMatches: string[];
  nameMatches: string[];
  monogram: string;
  bgHex: string;
  fgHex: string;
  accentHex: string;
  imageUrl?: string;
}

const BRAND_SPECS: BrandIdentitySpec[] = [
  // Core Wholesale Brands
  {
    idMatches: ['brand-astonish', 'astonish'],
    nameMatches: ['astonish'],
    monogram: 'AST',
    bgHex: '#0F766E',
    fgHex: '#FFFFFF',
    accentHex: '#2DD4BF',
  },
  {
    idMatches: ['brand-tapatio', 'tapatio'],
    nameMatches: ['tapatío', 'tapatio'],
    monogram: 'TAP',
    bgHex: '#B91C1C',
    fgHex: '#FEF3C7',
    accentHex: '#F59E0B',
  },
  {
    idMatches: ['brand-lecreuset', 'lecreuset'],
    nameMatches: ['le creuset'],
    monogram: 'LC',
    bgHex: '#EA580C',
    fgHex: '#FFFFFF',
    accentHex: '#FDBA74',
  },
  {
    idMatches: ['brand-kitkin', 'kitkin'],
    nameMatches: ['kit & kin', 'kit&kin'],
    monogram: 'K&K',
    bgHex: '#15803D',
    fgHex: '#FFFFFF',
    accentHex: '#86EFAC',
  },
  // BWS Alcohol & Drinks Brands
  {
    idMatches: ['the-glenallachie', 'glenallachie'],
    nameMatches: ['glenallachie'],
    monogram: 'GA',
    bgHex: '#3B1F16',
    fgHex: '#FDE68A',
    accentHex: '#D97706',
  },
  {
    idMatches: ['chopin-vodka', 'chopin'],
    nameMatches: ['chopin'],
    monogram: 'CH',
    bgHex: '#0F172A',
    fgHex: '#F8FAFC',
    accentHex: '#94A3B8',
  },
  {
    idMatches: ['kanonkop'],
    nameMatches: ['kanonkop'],
    monogram: 'KK',
    bgHex: '#6B1D2F',
    fgHex: '#FDF2F8',
    accentHex: '#F472B6',
  },
  {
    idMatches: ['inverroche'],
    nameMatches: ['inverroche'],
    monogram: 'INV',
    bgHex: '#14532D',
    fgHex: '#FEF3C7',
    accentHex: '#FBBF24',
  },
  {
    idMatches: ['castle-lager'],
    nameMatches: ['castle lager'],
    monogram: 'CL',
    bgHex: '#991B1B',
    fgHex: '#FEF08A',
    accentHex: '#FACC15',
  },
  {
    idMatches: ['billecart-salmon'],
    nameMatches: ['billecart'],
    monogram: 'BS',
    bgHex: '#831843',
    fgHex: '#FFF1F2',
    accentHex: '#F9A8D4',
  },
  {
    idMatches: ['del-maguey'],
    nameMatches: ['del maguey'],
    monogram: 'DM',
    bgHex: '#166534',
    fgHex: '#FEF9C3',
    accentHex: '#FACC15',
  },
  {
    idMatches: ['tequila-ocho', 'ocho'],
    nameMatches: ['tequila ocho', 'ocho'],
    monogram: '8',
    bgHex: '#1E293B',
    fgHex: '#E2E8F0',
    accentHex: '#38BDF8',
  },
  {
    idMatches: ['amarula'],
    nameMatches: ['amarula'],
    monogram: 'AM',
    bgHex: '#78350F',
    fgHex: '#FEF3C7',
    accentHex: '#F59E0B',
  },
  // Flagship Talent Commerce Brands
  {
    idMatches: ['brd-speed-store', 'speed'],
    nameMatches: ['speed.store', 'ishowspeed'],
    monogram: 'SPD',
    bgHex: '#B91C1C',
    fgHex: '#FFFFFF',
    accentHex: '#FACC15',
  },
  {
    idMatches: ['brd-the-outset', 'outset'],
    nameMatches: ['the outset'],
    monogram: 'OUT',
    bgHex: '#1E3A8A',
    fgHex: '#EFF6FF',
    accentHex: '#93C5FD',
  },
  {
    idMatches: ['brd-draper-james', 'draper-james'],
    nameMatches: ['draper james'],
    monogram: 'DJ',
    bgHex: '#1D4ED8',
    fgHex: '#FFFFFF',
    accentHex: '#F9A8D4',
  },
];

const FALLBACK_PALETTES = [
  { bgHex: '#18181B', fgHex: '#FFFFFF', accentHex: '#FF6A00' },
  { bgHex: '#1E293B', fgHex: '#F8FAFC', accentHex: '#38BDF8' },
  { bgHex: '#312E81', fgHex: '#EEF2FF', accentHex: '#A5B4FC' },
  { bgHex: '#064E3B', fgHex: '#ECFDF5', accentHex: '#34D399' },
  { bgHex: '#7C2D12', fgHex: '#FFF7ED', accentHex: '#FB923C' },
  { bgHex: '#701A75', fgHex: '#FDF4FF', accentHex: '#E879F9' },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildMonogram(name: string): string {
  const words = name
    .replace(/·/g, ' ')
    .replace(/[^a-zA-Z0-9\s&]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w && !['the', 'and', 'of', 'uk'].includes(w.toLowerCase()));
  if (words.length === 0) return name.slice(0, 2).toUpperCase() || 'BR';
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return `${words[0][0] || ''}${words[1][0] || ''}`.toUpperCase();
}

export function resolveBrandIdentity(brandId?: string, brandName?: string) {
  const idLower = (brandId || '').trim().toLowerCase();
  const nameLower = (brandName || '').trim().toLowerCase();
  const matched = BRAND_SPECS.find(
    (s) =>
      s.idMatches.some((k) => idLower === k || idLower.includes(k)) ||
      s.nameMatches.some((k) => nameLower.includes(k))
  );
  if (matched) return matched;

  const palette = FALLBACK_PALETTES[hashString(idLower || nameLower || 'mercenta') % FALLBACK_PALETTES.length];
  return {
    idMatches: [],
    nameMatches: [],
    monogram: buildMonogram(brandName || brandId || 'Brand'),
    ...palette,
  };
}

interface UnifiedBrandLogoProps {
  brandId?: string;
  brandName: string;
  logoUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_STYLES: Record<NonNullable<UnifiedBrandLogoProps['size']>, string> = {
  xs: 'w-6 h-6 text-[9px]',
  sm: 'w-8 h-8 text-[10px]',
  md: 'w-10 h-10 text-[11px]',
  lg: 'w-12 h-12 text-xs',
};

export const UnifiedBrandLogo: React.FC<UnifiedBrandLogoProps> = ({
  brandId,
  brandName,
  logoUrl,
  size = 'sm',
  className = '',
}) => {
  const appearance = useOptionalAppearance();
  const radiusClass = appearance?.logoShape === 'circle' ? 'rounded-full' : 'rounded-lg';
  const [imgFailed, setImgFailed] = useState(false);

  const spec = resolveBrandIdentity(brandId, brandName);
  const src = logoUrl || spec.imageUrl;

  if (src && !imgFailed) {
    return (
      <span
        title={brandName}
        className={`inline-flex items-center justify-center shrink-0 overflow-hidden bg-white border border-zinc-200 dark:border-zinc-700 ${SIZE_STYLES[size]} ${radiusClass} ${className}`}
      >
        <img
          src={src}
          alt={`${brandName} logo`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-0.5"
        />
      </span>
    );
  }

  return (
    <span
      title={brandName}
      aria-label={`${brandName} mark`}
      style={{
        backgroundColor: spec.bgHex,
        color: spec.fgHex,
      }}
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden font-sans font-extrabold tracking-tight border border-black/15 dark:border-white/15 select-none ${SIZE_STYLES[size]} ${radiusClass} ${className}`}
    >
      <span
        aria-hidden="true"
        style={{ backgroundColor: spec.accentHex }}
        className="absolute inset-x-0 bottom-0 h-[2.5px] opacity-90"
      />
      <span className="leading-none">{spec.monogram}</span>
    </span>
  );
};
