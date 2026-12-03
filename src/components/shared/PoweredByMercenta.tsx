import React from 'react';
import { BrandMark } from '@/components/shared/BrandMark';

interface PoweredByMercentaProps {
  compact?: boolean;
  className?: string;
}

export const PoweredByMercenta: React.FC<PoweredByMercentaProps> = ({
  compact = false,
  className = '',
}) => {
  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/90 ${
        compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
      } ${className}`}
      title="Powered by Mercenta"
    >
      <span className="text-[10.5px] font-medium tracking-wide text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
        Powered by
      </span>
      <span className="inline-flex items-center gap-1.5">
        <BrandMark className={compact ? 'h-4 w-4' : 'h-[18px] w-[18px]'} alt="Mercenta logo" />
        <span
          className={`font-semibold tracking-tight text-zinc-950 dark:text-white whitespace-nowrap ${
            compact ? 'text-[11px]' : 'text-xs'
          }`}
        >
          Mercenta
        </span>
      </span>
    </div>
  );
};
