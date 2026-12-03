import React from 'react';
import type { AgencyLogoVariant } from '@/lib/api/platformClient';
import { useOptionalAppearance } from '@/context/AppearanceContext';

interface AgencyLogoProps {
  variant: AgencyLogoVariant;
  shortCode: string;
  agencyName: string;
  customLogoUrl?: string;
  accentHex?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-8 px-2.5 text-[11px]',
  md: 'h-10 px-3 text-xs',
  lg: 'h-12 px-4 text-sm',
};

const SVG_HEIGHT = {
  sm: 'h-4',
  md: 'h-5',
  lg: 'h-6',
};

export const AgencyLogo: React.FC<AgencyLogoProps> = ({
  variant,
  shortCode,
  agencyName,
  customLogoUrl,
  accentHex = '#18181B',
  size = 'md',
  className = '',
}) => {
  const [imgError, setImgError] = React.useState(false);
  const appearance = useOptionalAppearance();
  const shapeClass = appearance?.logoShape === 'circle' ? 'rounded-full' : 'rounded-lg';

  if (variant === 'custom' && customLogoUrl && !imgError) {
    return (
      <div
        title={agencyName}
        className={`inline-flex items-center gap-2 border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 shrink-0 overflow-hidden ${shapeClass} ${className}`}
      >
        <img
          src={customLogoUrl}
          alt={`${agencyName} logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className={size === 'sm' ? 'h-5 w-auto object-contain' : size === 'lg' ? 'h-8 w-auto object-contain' : 'h-6 w-auto object-contain'}
        />
        <span className="font-sans font-bold tracking-wider text-[11px] text-zinc-900 dark:text-zinc-100">
          {shortCode}
        </span>
      </div>
    );
  }

  switch (variant) {
    case 'caa':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center justify-center bg-white border border-zinc-200 dark:border-zinc-700 select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg
            viewBox="0 0 88 32"
            className={`${SVG_HEIGHT[size]} w-auto`}
            role="img"
            aria-label="Creative Artists Agency (CAA)"
          >
            <text
              x="44"
              y="25"
              textAnchor="middle"
              fill="#BC1F2F"
              fontFamily="'Helvetica Neue', Arial, sans-serif"
              fontWeight="900"
              fontSize="28"
              letterSpacing="-2.2"
            >
              CAA
            </text>
          </svg>
        </div>
      );

    case 'wme':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#090D16] text-white border border-zinc-800 select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 92 26" className={`${SVG_HEIGHT[size]} w-auto`} role="img" aria-label="WME">
            <rect x="2" y="4" width="4" height="18" fill="#38BDF8" />
            <text
              x="50"
              y="20"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="'Helvetica Neue', Arial, sans-serif"
              fontWeight="900"
              fontSize="21"
              letterSpacing="2.5"
            >
              WME
            </text>
          </svg>
        </div>
      );

    case 'uta':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center justify-center bg-[#18181B] text-white border border-zinc-700 select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 86 28" className={`${SVG_HEIGHT[size]} w-auto`} role="img" aria-label="UTA">
            <path d="M8 5v10a6 6 0 0 0 12 0V5" fill="none" stroke="#E11D48" strokeWidth="3.2" strokeLinecap="square" />
            <text
              x="54"
              y="21"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="'Helvetica Neue', Arial, sans-serif"
              fontWeight="900"
              fontSize="21"
              letterSpacing="1.5"
            >
              UTA
            </text>
          </svg>
        </div>
      );

    case 'wasserman':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#042F2E] text-white border border-[#0F766E] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 22 18" className="w-4 h-3.5 shrink-0 fill-[#2DD4BF]">
            <polygon points="0,2 4.2,2 7.5,11 11,3 14.5,11 17.8,2 22,2 16.5,16 12.6,16 11,11.2 9.4,16 5.5,16" />
          </svg>
          <span className="font-sans font-extrabold tracking-[0.14em]">WASSERMAN</span>
        </div>
      );

    case 'ymu':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#111827] text-white border border-[#9F1239] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span className="w-2 h-2 rounded-full bg-[#F43F5E] shrink-0" />
          <span className="font-sans font-black tracking-[0.2em]">YMU</span>
        </div>
      );

    case 'night':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#0F102B] text-[#E0E7FF] border border-[#4F46E5] font-sans font-bold tracking-[0.18em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0 fill-[#818CF8]">
            <path d="M11.5 10.8A5.5 5.5 0 0 1 5.2 4.5a5.5 5.5 0 1 0 6.3 6.3Z" />
          </svg>
          <span>NIGHT</span>
        </div>
      );

    case 'rocnation':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#14110B] text-[#FEF3C7] border border-[#B45309] font-serif font-bold tracking-[0.16em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 18 16" className="w-3.5 h-3.5 shrink-0 stroke-[#FBBF24] fill-none" strokeWidth="1.6">
            <polygon points="9,1 16,7 9,15 2,7" />
            <line x1="2" y1="7" x2="16" y2="7" />
          </svg>
          <span>ROC NATION</span>
        </div>
      );

    case 'hybe':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#18181B] text-white border border-zinc-600 font-sans font-extrabold tracking-[0.24em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span className="w-1.5 h-4 bg-[#F59E0B] inline-block shrink-0 rounded-sm" />
          <span>HYBE</span>
        </div>
      );

    case 'intertalent':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#064E3B] text-white border border-[#059669] font-sans font-bold tracking-[0.14em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span className="px-1 py-0.5 rounded bg-[#10B981] text-[#022C22] text-[9px] font-black leading-none">
            ITG
          </span>
          <span>INTERTALENT</span>
        </div>
      );

    case 'studio71':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#E11D48] text-white border border-[#F43F5E] font-sans font-black tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>STUDIO71</span>
        </div>
      );

    case 'webedia':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#1D4ED8] text-white border border-[#3B82F6] font-sans font-bold tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>WEBEDIA</span>
        </div>
      );

    case 'mavin':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-black text-[#FACC15] border border-zinc-700 font-sans font-black tracking-[0.2em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <svg viewBox="0 0 16 16" className="w-3 h-3 fill-[#FACC15] shrink-0">
            <polygon points="1,13 3,3 8,9 13,3 15,13" />
          </svg>
          <span>MAVIN</span>
        </div>
      );

    case 'temple':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#1E3A8A] text-white border border-[#3B82F6] font-sans font-bold tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>TEMPLE</span>
        </div>
      );

    case 'spaceship':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#1C1917] text-[#F59E0B] border border-[#D97706] font-sans font-extrabold tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>SPACESHIP</span>
        </div>
      );

    case 'plugged':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#7E22CE] text-white border border-[#A855F7] font-sans font-black tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>THE PLUG</span>
        </div>
      );

    case 'rising88':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#DC2626] text-white border border-[#EF4444] font-sans font-black tracking-widest select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>88RISING</span>
        </div>
      );

    case 'sment':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#F472B6]/15 text-[#F472B6] border border-[#F472B6]/50 font-sans font-extrabold tracking-wider select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>SM ENT</span>
        </div>
      );

    case 'yrf':
      return (
        <div
          title={agencyName}
          className={`inline-flex items-center gap-1.5 bg-[#7C2D12] text-[#FDE68A] border border-[#C2410C] font-serif font-bold tracking-widest select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>YRF</span>
        </div>
      );

    default:
      return (
        <div
          title={agencyName}
          style={{ backgroundColor: accentHex }}
          className={`inline-flex items-center gap-1.5 text-white border border-black/20 font-sans font-bold tracking-[0.16em] select-none shrink-0 overflow-hidden ${shapeClass} ${SIZE_MAP[size]} ${className}`}
        >
          <span>{shortCode.slice(0, 8)}</span>
        </div>
      );
  }
};
